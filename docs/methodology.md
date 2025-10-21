# Methodology note

This document provides the analytical backbone behind the Sentivac dashboard. It details the sources, transformations, modelling choices, and quality checks used in the project.

## Data sources

| Dataset | Location | Description |
| --- | --- | --- |
| `vaccinations.csv` | Our World in Data | Daily vaccination metrics per country (doses, partial, full, boosters). |
| `vaccinations_by_age_group.csv` | Our World in Data | Share of vaccinated population by age bracket. |
| `vaccinations_by_manufacturer.csv` | Our World in Data | Cumulative doses delivered by vaccine manufacturer. |
| `vaccination_locations.csv` | Our World in Data | Metadata (region, population) used for context. |

All files are downloaded directly by `scripts/prepare_datasets.py` and stored under `data/raw/`. The download step uses fixed URLs for reproducibility; no API tokens are required.

## Pre-processing pipeline (`scripts/prepare_datasets.py`)

1. **Input normalisation**
   - Parse dates to `datetime` and filter on the focus countries (France, Germany, Italy, Spain, Belgium, Netherlands, United Kingdom).
   - Forward/backward fill numeric columns per country to handle occasional missing days in the public feeds.
2. **Snapshot metrics**
   - Compute the latest coverage KPIs (partial, full, boosters).
   - Calculate 28-day gains and gaps to targets (90 % full, 80 % booster) for business interpretation.
3. **Weekly aggregation**
   - Resample daily doses to `W-MON` (Monday anchored weeks) to smooth daily volatility.
   - Keep the last value in the week for coverage percentages to avoid averaging percentages.
4. **Age and manufacturer profiles**
   - Select the most recent record per age group and manufacturer to build simple, up to date profiles.
5. **Forecasting**
   - Use the latest 26 weeks of French weekly doses.
   - Fit a `LinearRegression` from scikit-learn on the week index (simple trend model).
   - Floor negative predictions to the minimum of the last 4 observed weeks to avoid unphysical negative doses.
   - Persist the estimator (`models/france_weekly_vaccinations_linear.pkl`) and a machine readable model card (`models/model_card.json`).
6. **Exports**
   - Persist processed tables to `data/processed/` (parquet/csv) and public copies to `public/data/` for the dashboard.
   - Build a `dashboard.json` payload consumed by the React app with snapshot, weekly series, age mix, manufacturer mix, and forecast.

## Notebook

The notebook `notebooks/vaccination_analysis.ipynb` mirrors the pipeline and adds exploratory commentary:

- Data overview and sanity checks (shape, ranges, null rates).
- Weekly line charts for all countries, heatmap style comparisons.
- Age coverage bars and manufacturer pies (Plotly).
- Reimplementation of the regression to expose coefficients inline (for audit).
- Business commentary blocks (insights, recommended actions).

`make notebook` will execute the notebook and save an audited copy `vaccination_analysis-executed.ipynb` with outputs embedded.

## Dashboard data flow

```
Our World in Data CSVs
        │
        ▼
scripts/prepare_datasets.py
        │
        ├─ data/processed/*.csv  (long term storage)
        └─ public/data/dashboard.json (+ csv mirrors)
                │
                ▼
React components (src/components/VaccinationDashboard.tsx)
        │
        └─ KPI cards, line charts, bar charts, pie chart, textual insights
```

## Quality checks

- **Sanity assertions**: pipeline raises `FileNotFoundError` if raw files are missing; model training uses `.dropna` on weekly doses.
- **Manual validation**: notebook cells compare raw vs processed aggregates (e.g., sum of weekly doses equals sum of daily doses).
- **Continuous reproducibility**: `make data` is idempotent; running it multiple times regenerates the same outputs given unchanged sources.
- **Dashboard build**: `npm run build` is part of the recommended verification checklist to ensure TypeScript integrity after any change.

## Limitations and next steps

- OWID stops French vaccination feeds mid-2023; the trend model therefore extrapolates a decreasing curve. The forecast floor keeps a realistic minimum but does not capture new campaigns.
- No sub national granularity is included (department level data is not available in OWID). Extending the pipeline with data.gouv.fr sources would unlock finer operational steering.
- Manufacturer mix uses cumulative doses; it does not reflect real time inventory. Integrating supply chain APIs would refine stock insights.
- The current model is univariate. An upgrade path could leverage mobility, cases, or seasonality to improve forecasts (Prophet, ARIMA, or Gradient Boosted Trees).

Please refer to `docs/tooling.md` for automation details and `docs/privacy_ethics.md` for compliance considerations.
