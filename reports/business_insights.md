# Business insight memo

**Date**: 21 Oct 2025  
**Prepared for**: Direction Generale de la Sante (France)  
**Data version**: Generated via `scripts/prepare_datasets.py` on 21 Oct 2025 (OWID snapshots up to 10 Jul 2023).

## Executive summary

France maintains a solid baseline coverage (78.4 % fully vaccinated) but momentum stalled in the last 28 days. Boosters trail the 80 % target by 9.7 points. Youth cohorts remain the weakest link, while the country is strongly reliant on Pfizer/BioNTech for supply.

## Key findings

1. **Coverage plateau** – No gain in full vaccination over 28 days, whereas Spain and Italy still add +0.3 pts.  
2. **Booster lag** – France +0.4 pt booster gain over 28 days vs +0.8 pts in Germany; gap to 80 % sits at 9.7 pts.  
3. **Age imbalance** – 0-17 years olds at 28.1 % full coverage vs 85 % for 65+.  
4. **Supplier concentration** – Pfizer/BioNTech = 78.6 % of cumulative doses; Moderna only 15.6 %.  
5. **Peer comparison** – Netherlands trails at 67 % full coverage (gap to 90 % = 23 pts), impacting herd protection in Benelux travel corridors.

## Actions (S+1 focus)

| Action | Owner | Deadline | Impact |
| --- | --- | --- | --- |
| Launch youth vaccination campaign (TikTok, Twitch, campus events) | DGS Comms | 2 weeks | Increase uptake in 0-24 segment |
| Booster SMS reminders for 65+ in departments with <1 pt gain over 28 days | CNAM | 1 week | Close booster gap faster |
| Negotiate additional Moderna lots to reach 30 % share | Supply taskforce | 1 month | Lower single supplier risk |
| Share dashboard link + storytelling deck with ARS directors | PMO | Immediate | Harmonise messaging |

## Risk register

- **Data staleness**: OWID France feed stops mid 2023. Additional local sources should be plugged for live operations.
- **Behavioural fatigue**: plateau indicates message saturation; communications need fresh narratives.
- **International influence**: low coverage in Netherlands could import pressure into French border regions; monitor cross border flows.

## Monitoring plan

- Weekly refresh of the data pipeline with updated OWID CSVs.
- Track conversion metrics from youth campaigns (click through, bookings).
- Compare forecasted weekly doses (currently floored at latest observed levels: ~3 000/week) against pharmacy deliveries to detect drift.

## Appendix

- Dashboard: `/src/components/VaccinationDashboard.tsx`  
- Data exports: `public/data/*.json|csv`  
- Model card: `models/model_card.json`  
- Notebook evidence: `notebooks/vaccination_analysis.ipynb`
