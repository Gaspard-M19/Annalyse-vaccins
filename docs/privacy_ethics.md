# Privacy, ethics, and compliance

The Sentivac stack is designed to operate entirely on public, aggregated data. This document summarises the safeguards and expectations when using or extending the project.

## Data handling

- **Source**: Our World in Data publishes country level vaccination metrics collected from official government dashboards. No personal data is exposed.
- **Storage**: Raw files are stored in `data/raw/`, processed datasets in `data/processed/`, and client facing JSON/CSV in `public/data/`. All files are plain text and can be audited easily.
- **Retention**: Regenerating the pipeline replaces processed artefacts. Version control (git) documents how values evolve over time.

## Personally identifiable information (PII)

- No PII is ingested or produced. The lowest granularity is the country level.
- Age group coverage uses buckets (0-17, 18-24, etc.) and cannot be traced back to a specific person.
- Model outputs are aggregated weekly totals; no individual level forecasting is performed.

## GDPR alignment

- Lawfulness: datasets are licensed for open reuse (CC BY). No consent is required for aggregated information.
- Transparency: the dashboard footer and README reference the sources and regeneration scripts.
- Data minimisation: only the metrics required for the analysis are retained (doses, coverage, boosters, manufacturer share).
- Accuracy: a refresh command (`make data`) is provided to regenerate the datapack regularly. Stale data should not be used for operational decisions.

## Ethical considerations

- **Bias**: OWID aggregates national reporting; any bias or delay in official publication will propagate. Cross check with local surveillance before enforcing strong actions.
- **Interpretation**: The linear forecast is simplistic and bounded by recent behaviour. Do not interpret it as a long term epidemiological model.
- **Actions**: Recommendations are provided as guidance. Final decisions must incorporate contextual factors (vaccine acceptance, supply logistics, policy constraints).
- **Equity**: When targeting specific age groups or regions, ensure equitable access to vaccines to avoid reinforcing disparities.

## Security

- The repo contains no secrets or credentials.
- Docker image builds do not embed private keys.
- Users are responsible for securing any additional data they might plug into the pipeline.

## When extending the project

1. Document new sources, especially if they introduce identifiable data.
2. Update this note with a DPIA summary when working below country level.
3. Keep the dashboard transparent by mentioning model limitations and last refresh date.
4. If connecting to APIs with restricted data, prefer environment variables or secret managers rather than hard coded tokens.

The guiding principle is simple: **be transparent, avoid harm, and empower informed decisions without compromising citizen privacy.**
