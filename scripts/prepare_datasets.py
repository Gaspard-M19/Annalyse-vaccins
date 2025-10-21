"""
Pipeline script to curate vaccination analytics datasets for the dashboard.

Steps performed:
1. Load raw Open Data (Our World in Data vaccination feeds).
2. Clean and homogenise datasets for the focus geography list.
3. Compute business-friendly aggregates and model features.
4. Train a lightweight forecasting model for France weekly vaccinations.
5. Persist processed artefacts used by the React frontend and documentation.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from typing import Dict, Iterable, List

import joblib
import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import r2_score

PROJECT_ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = PROJECT_ROOT / "data" / "raw"
PROCESSED_DIR = PROJECT_ROOT / "data" / "processed"
MODELS_DIR = PROJECT_ROOT / "models"
PUBLIC_DATA_DIR = PROJECT_ROOT / "public" / "data"

COUNTRIES_OF_INTEREST = [
    "France",
    "Germany",
    "Italy",
    "Spain",
    "Belgium",
    "Netherlands",
    "United Kingdom",
]

RAW_FILES = {
    "vaccinations": RAW_DIR / "vaccinations.csv",
    "locations": RAW_DIR / "vaccination_locations.csv",
    "age_group": RAW_DIR / "vaccinations_by_age_group.csv",
    "manufacturer": RAW_DIR / "vaccinations_by_manufacturer.csv",
}


@dataclass
class ForecastResult:
    issue_date: date
    horizon_weeks: int
    predictions: List[Dict[str, float]]
    model_metadata: Dict[str, float]

    def to_dict(self) -> Dict[str, object]:
        return {
            "issue_date": self.issue_date.isoformat(),
            "horizon_weeks": self.horizon_weeks,
            "predictions": self.predictions,
            "model_metadata": self.model_metadata,
        }


def _ensure_directories() -> None:
    """Create expected output folders if they are missing."""
    for directory in (PROCESSED_DIR, MODELS_DIR, PUBLIC_DATA_DIR):
        directory.mkdir(parents=True, exist_ok=True)


def _load_csv(path: Path, **kwargs) -> pd.DataFrame:
    if not path.exists():
        raise FileNotFoundError(f"Missing raw data file: {path}")
    return pd.read_csv(path, **kwargs)


def load_vaccination_timeseries() -> pd.DataFrame:
    """Load main vaccination timeseries filtered to countries of interest."""
    df = _load_csv(
        RAW_FILES["vaccinations"],
        usecols=lambda col: True,
    )
    df["date"] = pd.to_datetime(df["date"], errors="coerce")
    df = df[df["location"].isin(COUNTRIES_OF_INTEREST)].copy()
    df.sort_values(["location", "date"], inplace=True)
    numeric_cols = df.select_dtypes(include=[np.number]).columns
    df[numeric_cols] = df.groupby("location")[numeric_cols].transform(
        lambda frame: frame.ffill().bfill()
    )
    return df


def compute_country_latest_snapshot(timeseries: pd.DataFrame) -> pd.DataFrame:
    """Return last available metrics per country with growth indicators."""
    latest = timeseries.groupby("location").tail(1).copy()
    latest.rename(
        columns={
            "people_vaccinated_per_hundred": "people_vaccinated_pct",
            "people_fully_vaccinated_per_hundred": "fully_vaccinated_pct",
            "total_boosters_per_hundred": "boosters_pct",
            "total_vaccinations_per_hundred": "total_doses_pct",
            "daily_people_vaccinated": "daily_people_vaccinated",
        },
        inplace=True,
    )

    trend_window = 28
    history = timeseries.groupby("location").tail(trend_window + 1)
    deltas = history.groupby("location").agg(
        {
            "people_fully_vaccinated_per_hundred": lambda series: series.iloc[-1]
            - series.iloc[0],
            "total_boosters_per_hundred": lambda series: series.iloc[-1] - series.iloc[0],
            "daily_vaccinations_per_million": "mean",
        }
    )
    deltas.rename(
        columns={
            "people_fully_vaccinated_per_hundred": "pct_point_gain_28d",
            "total_boosters_per_hundred": "booster_gain_28d",
            "daily_vaccinations_per_million": "daily_avg_per_million_28d",
        },
        inplace=True,
    )

    merged = latest.merge(deltas, left_on="location", right_index=True, how="left")
    merged["full_gap_to_90pct"] = (90 - merged["fully_vaccinated_pct"]).clip(lower=0)
    merged["booster_gap_to_80pct"] = (80 - merged["boosters_pct"]).clip(lower=0)
    columns_to_keep = [
        "location",
        "date",
        "people_vaccinated_pct",
        "fully_vaccinated_pct",
        "boosters_pct",
        "total_doses_pct",
        "daily_people_vaccinated",
        "pct_point_gain_28d",
        "booster_gain_28d",
        "daily_avg_per_million_28d",
        "full_gap_to_90pct",
        "booster_gap_to_80pct",
    ]
    return merged[columns_to_keep]


def compute_weekly_timeseries(timeseries: pd.DataFrame) -> pd.DataFrame:
    """Aggregate daily time series to a weekly grain for dashboard charts."""
    timeseries = timeseries.set_index("date")
    weekly = []
    for location, subset in timeseries.groupby("location"):
        weekly_subset = (
            subset.assign(
                daily_vaccinations=subset["daily_vaccinations"].fillna(0),
                daily_vaccinations_per_million=subset["daily_vaccinations_per_million"].fillna(0),
            )
            .resample("W-MON")
            .agg(
                {
                    "daily_vaccinations": "sum",
                    "people_fully_vaccinated_per_hundred": "last",
                    "total_boosters_per_hundred": "last",
                    "daily_vaccinations_per_million": "mean",
                }
            )
            .rename(columns={"daily_vaccinations": "weekly_administered_doses"})
        )
        weekly_subset["location"] = location
        weekly.append(weekly_subset.reset_index())
    weekly_df = pd.concat(weekly, ignore_index=True)
    return weekly_df[
        [
            "date",
            "location",
            "weekly_administered_doses",
            "people_fully_vaccinated_per_hundred",
            "total_boosters_per_hundred",
            "daily_vaccinations_per_million",
        ]
    ]


def compute_france_age_profile() -> pd.DataFrame:
    """Return the most recent vaccination coverage by age group for France."""
    df = _load_csv(RAW_FILES["age_group"])
    df = df[df["location"] == "France"].copy()
    df["date"] = pd.to_datetime(df["date"], errors="coerce")
    df.sort_values(["age_group", "date"], inplace=True)
    latest = df.groupby("age_group").tail(1)
    rename_map = {
        "people_vaccinated_per_hundred": "people_vaccinated_pct",
        "people_fully_vaccinated_per_hundred": "fully_vaccinated_pct",
        "people_with_booster_per_hundred": "boosted_pct",
    }
    return latest[["age_group", "date", *rename_map.keys()]].rename(columns=rename_map)


def compute_france_manufacturer_mix() -> pd.DataFrame:
    """Compute cumulative manufacturer share for France."""
    df = _load_csv(RAW_FILES["manufacturer"])
    df = df[df["location"] == "France"].copy()
    df["date"] = pd.to_datetime(df["date"], errors="coerce")
    latest = df.sort_values("date").groupby("vaccine").tail(1)
    total_doses = latest["total_vaccinations"].sum()
    latest["share_pct"] = (latest["total_vaccinations"] / total_doses) * 100
    return latest[["vaccine", "date", "total_vaccinations", "share_pct"]]


def _train_france_forecast(weekly: pd.DataFrame) -> ForecastResult:
    france = weekly[
        (weekly["location"] == "France") & weekly["weekly_administered_doses"].notna()
    ].copy()
    france.sort_values("date", inplace=True)
    france = france.iloc[-26:]  # focus on the most recent campaign cycles
    france["week_index"] = np.arange(len(france))
    X = france[["week_index"]].values
    y = france["weekly_administered_doses"].values
    model = LinearRegression()
    model.fit(X, y)
    predictions = model.predict(X)
    r2 = r2_score(y, predictions)

    horizon = 4
    last_week_date = pd.to_datetime(france["date"].max())
    forecast_rows = []
    recent_floor = float(france["weekly_administered_doses"].tail(4).min())
    for step in range(1, horizon + 1):
        future_index = len(france) + step - 1
        forecast_value = float(model.predict(np.array([[future_index]])).item())
        forecast_value = max(forecast_value, recent_floor)
        forecast_date = (last_week_date + pd.to_timedelta(step, unit="W")).date()
        forecast_rows.append(
            {
                "week_ahead": step,
                "week_start": forecast_date.isoformat(),
                "forecast_weekly_vaccinations": max(forecast_value, 0.0),
            }
        )

    metadata = {
        "r2_score": float(r2),
        "coef": float(model.coef_[0]),
        "intercept": float(model.intercept_),
        "training_weeks": int(len(france)),
    }

    model_path = MODELS_DIR / "france_weekly_vaccinations_linear.pkl"
    joblib.dump(model, model_path)

    model_card = {
        "model_name": "French Weekly Vaccinations Linear Trend",
        "algorithm": "LinearRegression",
        "training_weeks": metadata["training_weeks"],
        "training_window_end": last_week_date.date().isoformat(),
        "features": ["week_index"],
        "target": "weekly_administered_doses",
        "performance": {"r2_score": metadata["r2_score"]},
        "limitations": [
            "Assumes linear trend; does not capture seasonality or abrupt policy shifts.",
            "Sensitive to missing weeks in historical data.",
            "Forecasts are floored to the minimum of the last four observed weeks to prevent negative doses.",
        ],
    }
    (MODELS_DIR / "model_card.json").write_text(json.dumps(model_card, indent=2), encoding="utf-8")

    return ForecastResult(
        issue_date=date.today(),
        horizon_weeks=horizon,
        predictions=forecast_rows,
        model_metadata=metadata,
    )


def export_processed_assets(
    snapshot: pd.DataFrame,
    weekly: pd.DataFrame,
    age_profile: pd.DataFrame,
    manufacturer: pd.DataFrame,
    forecast: ForecastResult,
) -> None:
    """Persist processed datasets to disk for the dashboard and documentation."""
    snapshot_path = PROCESSED_DIR / "country_snapshot.csv"
    weekly_path = PROCESSED_DIR / "country_weekly_timeseries.parquet"
    age_path = PROCESSED_DIR / "france_age_profile.csv"
    manufacturer_path = PROCESSED_DIR / "france_manufacturer_mix.csv"
    forecast_path = PROCESSED_DIR / "france_forecast.json"

    snapshot.to_csv(snapshot_path, index=False)
    weekly.to_parquet(weekly_path, index=False)
    age_profile.to_csv(age_path, index=False)
    manufacturer.to_csv(manufacturer_path, index=False)
    forecast_path.write_text(json.dumps(forecast.to_dict(), indent=2), encoding="utf-8")

    snapshot.to_csv(PUBLIC_DATA_DIR / "country_snapshot.csv", index=False)
    weekly.to_csv(PUBLIC_DATA_DIR / "country_weekly_timeseries.csv", index=False)
    age_profile.to_csv(PUBLIC_DATA_DIR / "france_age_profile.csv", index=False)
    manufacturer.to_csv(PUBLIC_DATA_DIR / "france_manufacturer_mix.csv", index=False)

    snapshot_json = snapshot.copy()
    snapshot_json["date"] = pd.to_datetime(snapshot_json["date"]).dt.strftime("%Y-%m-%d")
    weekly_france = (
        weekly[weekly["location"] == "France"].sort_values("date").copy()
    )
    weekly_france["date"] = pd.to_datetime(weekly_france["date"]).dt.strftime("%Y-%m-%d")
    weekly_peers = weekly[weekly["location"] != "France"].copy()
    weekly_peers["date"] = pd.to_datetime(weekly_peers["date"]).dt.strftime("%Y-%m-%d")
    age_json = age_profile.copy()
    age_json["date"] = pd.to_datetime(age_json["date"]).dt.strftime("%Y-%m-%d")
    manufacturer_json = manufacturer.copy()
    manufacturer_json["date"] = pd.to_datetime(manufacturer_json["date"]).dt.strftime("%Y-%m-%d")

    dashboard_payload = {
        "generated_at": forecast.issue_date.isoformat(),
        "snapshot": snapshot_json.to_dict(orient="records"),
        "france": {
            "weekly": weekly_france.to_dict(orient="records"),
            "age_profile": age_json.to_dict(orient="records"),
            "manufacturer_mix": manufacturer_json.to_dict(orient="records"),
            "forecast": forecast.to_dict(),
        },
        "eu_peers_weekly": weekly_peers.to_dict(orient="records"),
    }
    (PUBLIC_DATA_DIR / "dashboard.json").write_text(json.dumps(dashboard_payload, indent=2), encoding="utf-8")


def main() -> Dict[str, Iterable[Path]]:
    _ensure_directories()
    timeseries = load_vaccination_timeseries()
    snapshot = compute_country_latest_snapshot(timeseries)
    weekly = compute_weekly_timeseries(timeseries)
    age_profile = compute_france_age_profile()
    manufacturer = compute_france_manufacturer_mix()
    forecast = _train_france_forecast(weekly)
    export_processed_assets(snapshot, weekly, age_profile, manufacturer, forecast)

    return {
        "processed": [
            PROCESSED_DIR / "country_snapshot.csv",
            PROCESSED_DIR / "country_weekly_timeseries.parquet",
            PROCESSED_DIR / "france_age_profile.csv",
            PROCESSED_DIR / "france_manufacturer_mix.csv",
            PROCESSED_DIR / "france_forecast.json",
        ],
        "models": [MODELS_DIR / "france_weekly_vaccinations_linear.pkl", MODELS_DIR / "model_card.json"],
        "public": [PUBLIC_DATA_DIR / "dashboard.json"],
    }


if __name__ == "__main__":
    outputs = main()
    print("Generated artefacts:")
    for category, paths in outputs.items():
        print(f"- {category}")
        for path in paths:
            print(f"  • {path.relative_to(PROJECT_ROOT)}")
