# Sentivac - Vaccine Intelligence Toolkit

End to end analytics stack to monitor vaccination dynamics, surface operational insights, and communicate actions to both technical and business stakeholders. The repository ships with a reproducible data pipeline, an interactive React dashboard, a research notebook, business reports, and supporting compliance documentation.

## Table of contents

1. [Scope](#scope)
2. [Architecture](#architecture)
3. [Quick start](#quick-start)
4. [Reproduce the data products](#reproduce-the-data-products)
5. [Deliverables and rubric mapping](#deliverables-and-rubric-mapping)
6. [Business highlights](#business-highlights)
7. [Privacy and ethics](#privacy-and-ethics)
8. [Repository map](#repository-map)
9. [Credits](#credits)

## Scope

The objective is to answer three questions for health decision makers:

- **What is happening?** Monitor vaccination pace, age group coverage, and manufacturer exposure across France and peer countries.
- **What will happen?** Provide short term forecasts on doses to plan staffing and logistics.
- **What should we do?** Translate analytics into clear actions and storytelling material for non technical stakeholders.

The stack is intentionally opinionated: it relies entirely on open data (Our World in Data) and can be reproduced locally or inside a container.

## Architecture

- **Data pipeline**: `scripts/prepare_datasets.py` downloads raw CSV files, cleans and homogenises metrics, trains a linear regression for French weekly forecasts, and persists artefacts in `data/processed/` and `public/data/`.
- **Analytics notebook**: `notebooks/vaccination_analysis.ipynb` (with executed version) documents the exploration, joins, charts, and modelling steps used in the product.
- **Interactive dashboard**: React + Vite application under `src/`, fuelled by `public/data/dashboard.json` and related CSV exports.
- **Documentation**: `docs/`, `reports/`, and `slides/` host methodology notes, business storytelling, privacy statements, and an exec friendly narrative.
- **Tooling**: `requirements.txt`, `Makefile`, and `Dockerfile` ensure one command bootstrap for analysts and reviewers.

## Quick start

```bash
# 1. Install toolchains
npm install
python -m pip install -r requirements.txt

# 2. Regenerate data & models
make data

# 3. Launch the dashboard
npm run dev
#   -> http://localhost:5173/

# 4. (optional) Execute the notebook for audit
make notebook
```

Prefer containers? `make docker-build` followed by `make docker-run` will serve the static dashboard on port 4173 after running the pipeline inside the image.

## Reproduce the data products

| Artefact | Command | Output |
| --- | --- | --- |
| Unified datasets | `make data` | `data/processed/*.csv`, `public/data/dashboard.json` |
| Notebook execution | `make notebook` | `notebooks/vaccination_analysis-executed.ipynb` |
| Front build | `npm run build` | `dist/` with production assets |
| Linear model card | Generated automatically in `models/model_card.json` |

Key environment variables are not required: all sources are public and hard coded in the pipeline.

## Deliverables and rubric mapping

-  **Functional delivery**: analytical dashboard plus executed notebook with charts and model outputs.
-  **Documentation & clarity**: methodology (`docs/methodology.md`), tooling notes (`docs/tooling.md`), and README walkthrough.
-  **Portability**: `requirements.txt`, `Makefile`, and `Dockerfile` guarantee reproducibility on bare metal or containers.
-  **Adaptability & storytelling**: non technical storyline (`docs/non_tech_brief.md`) and pitch-ready slides (`slides/presentation.md`).
-  **Business insights, actions, storytelling**: consolidated in `reports/business_insights.md` and surfaced in the app.
-  **Data preprocess & homogenisation**: covered by the Python pipeline and notebook sections.
-  **Privacy & ethics**: dedicated note in `docs/privacy_ethics.md` and highlighted inside the dashboard.
-  **Viz variety**: temporal line, bar-by-age, pie mix, KPI cards, and textual insights.
-  **ML models**: weekly linear regression (model pickle + card) with quantitative metrics.

## Business highlights

Short version (full breakdown in `reports/business_insights.md`):

1. France coverage plateaus at **78.4 %** (0 pt gain sur 28 j) and still misses the booster goal by **9.7 pts**.  
2. The **0-17** cohort is the weakest link (28.1 % fully vaccinated) while seniors keep a booster gap.  
3. Pfizer/BioNTech delivers **78.5 %** of doses  high single supplier dependence.  
4. Short term forecast keeps **~12 000** doses over the next 4 weeks (floor on latest flows)  align staffing and cold chain.  
5. Focus actions: youth oriented campaigns, targeted booster reminders for seniors, and supplier diversification.

Quantitative values refresh after each pipeline run; the dashboard always reflects the latest export.

## Privacy and ethics

- Only aggregated datasets from OWID are used; no personal or sensitive data enters the workflow.
- All files in `public/data/` are licenced under Creative Commons Attribution.
- Model explainability: coefficients and R2 are displayed to keep stakeholders aware of limits (trend based, no seasonality).
- Recommended usage: cross check forecasts with ground intelligence before reallocating critical stock.
- Detailed policy and GDPR assessment lives in `docs/privacy_ethics.md`.

## Repository map

```
.
 data/
   raw/                # Open-data snapshots (downloaded)
   processed/          # Clean tables + forecast export
 public/data/           # Static assets consumed by the dashboard
 notebooks/             # Research notebook + executed copy
 scripts/               # Data preparation and notebook generator
 src/                   # React dashboard (Vite + TypeScript)
 docs/                  # Methodology, tooling, ethics, non-tech brief
 reports/               # Business insight memo
 slides/                # Storytelling deck in Markdown
 models/                # Trained estimator + model card
 requirements.txt       # Python dependencies
 Makefile               # Automation entry points
 Dockerfile             # Container recipe (pipeline + static hosting)
```

## Credits

- Data: Our World in Data  COVID-19 vaccination datasets (locations, age groups, manufacturers).
- Icons: [lucide.dev](https://lucide.dev/).
- Charts: [Recharts](https://recharts.org/).

Have ideas or discover an issue? Open a ticket or drop a note in `reports/business_insights.md` for traceability.
