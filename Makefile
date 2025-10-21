PYTHON ?= python
PIP ?= $(PYTHON) -m pip
NODE ?= npm

.PHONY: help install data notebook dev build docker-build docker-run clean

help: ## show available targets
	@printf "Available targets:\n"
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'

install: ## install node modules and python dependencies
	$(NODE) install
	$(PIP) install -r requirements.txt

data: ## download raw data, prepare datasets, train model, export dashboard payload
	$(PYTHON) scripts/prepare_datasets.py

notebook: ## execute the analysis notebook and write an executed copy
	$(PYTHON) -m nbconvert --to notebook --execute notebooks/vaccination_analysis.ipynb --output vaccination_analysis-executed.ipynb --output-dir notebooks

dev: ## start the Vite development server
	$(NODE) run dev

build: ## regenerate data and build the production bundle
	$(MAKE) data
	$(NODE) run build

docker-build: ## build the docker image (pipeline + static server)
	docker build -t sentivac .

docker-run: ## run the docker image locally on port 4173
	docker run --rm -p 4173:4173 sentivac

clean: ## delete generated datasets, models, notebooks, and dist assets
	$(RM) -r data/processed public/data/country_snapshot.csv public/data/country_weekly_timeseries.csv public/data/france_age_profile.csv public/data/france_manufacturer_mix.csv public/data/dashboard.json models dist notebooks/vaccination_analysis-executed.ipynb
	@mkdir -p data/processed public/data models
