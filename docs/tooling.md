# Tooling and automation

This note explains how to operate the repository efficiently: install dependencies, regenerate datasets, run quality checks, and containerise the stack.

## Environments

- **Node.js**: used for the React frontend (Vite + TypeScript). Target version: 18+.
- **Python**: data pipeline and notebook (tested on Python 3.10). Virtual environments are recommended but not enforced.

## Commands of interest

| Task | Command | Notes |
| --- | --- | --- |
| Install JS deps | `npm install` | Installs React, Recharts, Lucide icons, etc. |
| Install Python deps | `python -m pip install -r requirements.txt` | Pandas, scikit-learn, Plotly, nbconvert. |
| Generate datasets | `make data` | Downloads raw data, cleans, trains regression, pushes JSON/CSV to `public/data/`. |
| Execute notebook | `make notebook` | Runs the analysis notebook via `nbconvert`. |
| Launch dev server | `npm run dev` | Dashboard available on <http://localhost:5173/>. |
| Build production bundle | `npm run build` | Ensures TypeScript correctness and outputs `dist/`. |
| Docker image | `make docker-build` | Multi stage build (pipeline + static site). |
| Run container | `make docker-run` | Serves the built dashboard on port 4173. |
| Clean artefacts | `make clean` | Removes processed data, models, and dist output. |

The `Makefile` orchestrates the cross language steps and keeps the cognitive load low for reviewers.

## Makefile targets

```Makefile
install: ## install node and python dependencies
data: ## run the python pipeline
notebook: ## execute the notebook using nbconvert
dev: ## start the Vite dev server
build: ## run pipeline + front build (production)
docker-build: ## build container image with pipeline + static server
docker-run: ## run container (exposes 4173)
clean: ## wipe processed data, models, dist
```

> Tip: run `make help` to print the inline documentation for all targets.

## Continuous checks

Although no CI workflow is committed, the following sequence is encouraged before sharing work:

1. `make data`
2. `npm run build`
3. `make notebook`
4. `npm test` *(add tests when business logic grows)*

## Docker image

The provided `Dockerfile` ships two stages:

1. `builder`: installs Python dependencies, runs `scripts/prepare_datasets.py`, builds the React app.
2. `runner`: uses `node:20-alpine` to serve the static `dist/` folder through `npm exec serve` (configurable).

This approach keeps the runtime image lean and ensures that data and dashboard are generated from the same codebase.

## Data refresh workflow

1. Pull latest repo changes.
2. Run `make data` to fetch fresh OWID snapshots.
3. Commit updated files in `data/processed/`, `public/data/`, and `models/` if differences exist.
4. Optionally execute the notebook (`make notebook`) to refresh embedded outputs.
5. Rebuild the dashboard (`npm run build`) to double check TypeScript changes.

## Known caveats

- OWID data is updated irregularly; if the pipeline raises `FileNotFoundError`, check network connectivity.
- The linear regression uses a safety floor equal to the minimum of the last four observed weeks to avoid negative predictions. Update the modelling logic in `scripts/prepare_datasets.py` if you want a different behaviour.
- Remember to re-run `make data` whenever the raw URLs or processing logic change; otherwise the dashboard might display stale values.
