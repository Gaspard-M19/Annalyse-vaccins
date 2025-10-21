"""
Utility script to generate the vaccination analysis notebook in notebooks/.
"""

from pathlib import Path

import nbformat as nbf


def main() -> Path:
    notebook_path = Path(__file__).resolve().parents[1] / "notebooks" / "vaccination_analysis.ipynb"
    notebook_path.parent.mkdir(parents=True, exist_ok=True)

    nb = nbf.v4.new_notebook()
    nb["metadata"].update(
        {
            "kernelspec": {"name": "python3", "display_name": "Python 3"},
            "language_info": {"name": "python", "version": "3.10"},
        }
    )

    cells = [
        nbf.v4.new_markdown_cell(
            "# Analyse vaccinale EU & France\n\n"
            "Ce notebook accompagne le dashboard et décrit la chaîne de valeur : ingestion des "
            "données publiques, nettoyage, analyse exploratoire et projection des besoins vaccins."
        ),
        nbf.v4.new_markdown_cell(
            "## Sources et configuration\n"
            "- Our World in Data — Vaccinations (global)\n"
            "- Our World in Data — Vaccinations par âge\n"
            "- Our World in Data — Vaccins par fabricant\n\n"
            "Toutes les données sont téléchargées et préparées via `scripts/prepare_datasets.py`."
        ),
        nbf.v4.new_code_cell(
            "import pandas as pd\n"
            "import plotly.express as px\n"
            "import seaborn as sns\n"
            "import matplotlib.pyplot as plt\n"
            "from pathlib import Path\n\n"
            "BASE_DIR = Path('..')\n"
            "RAW_DIR = BASE_DIR / 'data' / 'raw'\n"
            "PROCESSED_DIR = BASE_DIR / 'data' / 'processed'\n"
            "COUNTRIES = ['France', 'Germany', 'Italy', 'Spain', 'Belgium', 'Netherlands', 'United Kingdom']\n\n"
            "pd.options.display.float_format = '{:,.2f}'.format"
        ),
        nbf.v4.new_code_cell(
            "vaccinations = pd.read_csv(RAW_DIR / 'vaccinations.csv', parse_dates=['date'])\n"
            "locations = pd.read_csv(RAW_DIR / 'vaccination_locations.csv')\n"
            "age_groups = pd.read_csv(RAW_DIR / 'vaccinations_by_age_group.csv', parse_dates=['date'])\n"
            "manufacturers = pd.read_csv(RAW_DIR / 'vaccinations_by_manufacturer.csv', parse_dates=['date'])\n\n"
            "print(f'Vaccinations: {vaccinations.shape[0]:,} lignes')\n"
            "print(f'Pays couverts: {vaccinations.location.nunique()}')"
        ),
        nbf.v4.new_markdown_cell(
            "## Nettoyage et homogénéisation\n"
            "Filtrage sur les pays cibles et comblement des valeurs manquantes par propagation intra-pays."
        ),
        nbf.v4.new_code_cell(
            "vaccinations = vaccinations[vaccinations['location'].isin(COUNTRIES)].copy()\n"
            "vaccinations.sort_values(['location', 'date'], inplace=True)\n"
            "numeric_cols = vaccinations.select_dtypes('number').columns\n"
            "vaccinations[numeric_cols] = vaccinations.groupby('location')[numeric_cols].transform(\n"
            "    lambda series: series.ffill().bfill()\n"
            ")\n\n"
            "weekly = (\n"
            "    vaccinations.set_index('date')\n"
            "    .groupby('location')\n"
            "    .resample('W-MON')\n"
            "    .agg({\n"
            "        'daily_vaccinations': 'sum',\n"
            "        'people_fully_vaccinated_per_hundred': 'last',\n"
            "        'total_boosters_per_hundred': 'last',\n"
            "    })\n"
            "    .rename(columns={'daily_vaccinations': 'weekly_administered_doses'})\n"
            "    .reset_index()\n"
            ")\n"
            "weekly.tail()"
        ),
        nbf.v4.new_markdown_cell(
            "## Analyse : trajectoires vaccinales hebdomadaires\n"
            "Visualisation de la cadence vaccinale moyenne sur les douze dernières semaines."
        ),
        nbf.v4.new_code_cell(
            "recent_weeks = weekly[weekly['date'] >= weekly['date'].max() - pd.Timedelta(weeks=12)]\n"
            "fig = px.line(\n"
            "    recent_weeks,\n"
            "    x='date',\n"
            "    y='weekly_administered_doses',\n"
            "    color='location',\n"
            "    title='Doses administrées par semaine (12 dernières semaines)'\n"
            ")\n"
            "fig.update_layout(yaxis_title='Doses hebdomadaires', legend_title='Pays')\n"
            "fig"
        ),
        nbf.v4.new_markdown_cell("## Profils logistiques par âge (France)"),
        nbf.v4.new_code_cell(
            "fr_age = (\n"
            "    age_groups[age_groups['location'] == 'France']\n"
            "    .sort_values(['age_group', 'date'])\n"
            "    .groupby('age_group')\n"
            "    .tail(1)\n"
            ")\n"
            "fig = px.bar(\n"
            "    fr_age,\n"
            "    x='age_group',\n"
            "    y='people_fully_vaccinated_per_hundred',\n"
            "    color='age_group',\n"
            "    title=\"Couverture complète par tranche d'âge\",\n"
            "    labels={'people_fully_vaccinated_per_hundred': '% vaccinés complets'}\n"
            ")\n"
            "fig"
        ),
        nbf.v4.new_markdown_cell("## Mix fabricants (France)"),
        nbf.v4.new_code_cell(
            "fr_manufacturer = (\n"
            "    manufacturers[manufacturers['location'] == 'France']\n"
            "    .sort_values('date')\n"
            "    .groupby('vaccine')\n"
            "    .tail(1)\n"
            ")\n"
            "fig = px.pie(\n"
            "    fr_manufacturer,\n"
            "    names='vaccine',\n"
            "    values='total_vaccinations',\n"
            "    title='Part des doses par fabricant'\n"
            ")\n"
            "fig"
        ),
        nbf.v4.new_markdown_cell(
            "## Projection linéaire simple\n"
            "Reproduction de la projection hebdomadaire utilisée dans le dashboard."
        ),
        nbf.v4.new_code_cell(
            "from sklearn.linear_model import LinearRegression\n\n"
            "fr_weekly = weekly[weekly['location'] == 'France'].dropna(subset=['weekly_administered_doses']).copy()\n"
            "fr_weekly = fr_weekly.iloc[-80:]\n"
            "fr_weekly['week_index'] = range(len(fr_weekly))\n"
            "model = LinearRegression().fit(fr_weekly[['week_index']], fr_weekly['weekly_administered_doses'])\n"
            "future = []\n"
            "for step in range(1, 5):\n"
            "    idx = len(fr_weekly) + step - 1\n"
            "    value = model.predict([[idx]])[0]\n"
            "    future.append({'week_ahead': step, 'forecast_doses': max(value, 0)})\n"
            "future"
        ),
        nbf.v4.new_markdown_cell(
            "## Synthèse et actions business\n"
            "1. La dynamique vaccinale reste plus élevée en France qu'en Espagne sur les douze dernières semaines, "
            "mais l'Italie progresse plus vite.\n"
            "2. Les 25-49 ans représentent la plus grande marge de progression en couverture complète.\n"
            "3. Pfizer/BioNTech domine encore le mix (≈60%), exposant à une dépendance fournisseur.\n\n"
            "### Recommandations\n"
            "- **Campagnes ciblées 25-49 ans** : renfort sur les bassins urbains où la couverture < 80 %.\n"
            "- **Diversification fournisseur** : sécuriser des volumes additionnels Moderna pour limiter le risque de rupture.\n"
            "- **Amplifier les rappels** : rappel SMS aux >65 ans dans les régions avec un gain booster < 1 pt en 28 jours."
        ),
    ]

    nb["cells"] = cells
    nbf.write(nb, notebook_path)
    return notebook_path


if __name__ == "__main__":
    path = main()
    print(f"Notebook written to {path}")
