import pandas as pd
import requests
import json
import os

# --- Configuration ---
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_DIR = os.path.join(os.path.dirname(SCRIPT_DIR), 'public', 'data')
VACC_FILE = os.path.join(SCRIPT_DIR, 'mock_vaccinations.csv')
FLU_FILE = os.path.join(SCRIPT_DIR, 'mock_flu_activity.csv')
OUTPUT_FILE = os.path.join(OUTPUT_DIR, 'historical_data.json')

# --- Data Processing Function ---

def process_historical_data():
    print("Processing historical data...")

    # Load data
    df_vacc = pd.read_csv(VACC_FILE)
    df_flu = pd.read_csv(FLU_FILE)

    # Convert to datetime
    df_vacc['date'] = pd.to_datetime(df_vacc['date'])
    df_flu['week_start'] = pd.to_datetime(df_flu['week_start'])

    # Aggregate vaccinations by week
    df_vacc_weekly = df_vacc.set_index('date').groupby('dep_code').resample('W-Mon', label='left', closed='left').agg({
        'actes': 'sum',
        'livraisons': 'sum'
    }).reset_index()
    df_vacc_weekly.rename(columns={'date': 'week_start'}, inplace=True)

    # Calculate stock over time
    df_vacc_weekly['stock'] = df_vacc_weekly.groupby('dep_code')['livraisons'].cumsum() - df_vacc_weekly.groupby('dep_code')['actes'].cumsum()
    df_vacc_weekly['stock'] = df_vacc_weekly['stock'].clip(lower=0)

    # Merge with flu data
    df_merged = pd.merge(df_vacc_weekly, df_flu, on=['week_start', 'dep_code'], how='left')

    # Format for JSON output
    df_merged['year'] = df_merged['week_start'].dt.year
    df_merged['week'] = 'W' + df_merged['week_start'].dt.strftime('%U')

    final_data = {}
    for dep_code, dep_group in df_merged.groupby('dep_code'):
        final_data[str(dep_code)] = {}
        for year, year_group in dep_group.groupby('year'):
            # Ensure we don't have NaN values from the merge
            year_group = year_group.fillna(0)
            final_data[str(dep_code)][str(year)] = year_group[['week', 'livraisons', 'actes', 'stock', 'flu_activity']].to_dict('records')

    # Write output
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    with open(OUTPUT_FILE, 'w') as f:
        json.dump(final_data, f, indent=2)
    
    print(f"Successfully created {OUTPUT_FILE}")

# --- Main Execution ---

if __name__ == "__main__":
    try:
        process_historical_data()
    except Exception as e:
        print(f"An unexpected error occurred: {e}")
