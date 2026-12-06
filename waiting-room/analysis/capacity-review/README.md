# The Waiting Room — capacity and duration-tail investigation

Exploratory review only. This directory is separate from the deployed site. The scripts read public aggregate data only and write to review_outputs/ by default. No personal patient data or simulated patient records are used as evidence. The repository is public; do not treat a review branch as confidential.

## Quick start

From this directory:

    python -m pip install -r requirements.txt
    python test_synthetic.py
    jupyter notebook waiting_room_review.ipynb

Or run the scripts independently:

    python tail_analysis.py
    python capacity_analysis.py

The defaults download PHS extracts. If downloads fail, obtain local copies from the source pages and run:

    python tail_analysis.py --weekly /path/to/weekly.csv --lookup /path/to/hospital_codes.csv
    python capacity_analysis.py --weekly /path/to/weekly.csv --beds /path/to/beds.csv

Optional lookup: HospitalCode and HospitalName. The default weekly window is 14 May 2023 to 22 November 2026, following the May 2023 attribution change. Record extraction dates and SHA-256 hashes for reproducibility. The beds resource is live and may be revised.

## Outputs

| Question | Output |
|---|---|
| Is breach severity changing? | conditional_trends.png, weekly_indicators.csv |
| Does the extreme tail grow disproportionately? | tail_scatter.png |
| Does a mixture predict held-out conditional tail composition better than a scale shift? | model_comparison.csv, heldout_predictions.png, heldout_predictions.csv, baseline_fits.csv, mixture_tuning.csv |
| Do unusually severe weeks cluster? | alert_clustering.csv, weekly_alerts.csv, alert_timeline.png |
| Is acute occupancy associated with extreme duration? | capacity_panel.csv, capacity_models.csv, occupancy_scatter.png |

### Model comparison

Fit a site-specific Weibull to pooled band counts in the first year (through 12 May 2024). This is a reference, not an independently established normal regime. A fixed-shape scale model derives predicted 8+ and 12+ proportions from the observed 4+ proportion. The mixture uses the reference Weibull and a slower version with one common multiplier selected using only the second year (through 11 May 2025). The mixture weight is derived from the observed four-hour share. Outside mixture support both models use the scale prediction; report scores overall and on supported weeks. The conditional log loss uses the three bands beyond four hours. Positive gain per breach means better predictions. The site bootstrap describes variation across hospitals, not all baseline/tuning uncertainty or cross-site dependence. Compare other distributions, baseline windows, site-specific multipliers and blocked resampling before drawing strong conclusions. Mixture weights are model parameters, not measured fractions exposed to capacity saturation.

### Clustering

The rolling alert definition follows the existing repository tail-alert approach, with at least 30 current breaches and 40 prior weeks. Count adjacent alert pairs and compare with a null permuting labels within site and calendar quarter. This is a descriptive reference, not a definitive p-value for saturation: overlapping rolling thresholds, serial dependence and trends may violate exchangeability. It addresses week-to-week persistence, not within-week strain. Check other thresholds and minimum counts.

### Capacity

Use episode-level denominators consistently. Aggregate weeks wholly within complete calendar quarters; exclude boundary-crossing weeks and site-quarters lacking an expected fully contained week. Join by hospital code and quarter to All Acute staffed and occupied bed-days. Bed data cover the entire quarter, not only retained weeks. Report unmatched sites and occupancy above 100%; repeat excluding those rows. Fit descriptive OLS percentage-point models with site and calendar-quarter fixed effects and site-clustered intervals. Compare demand alone, occupancy, fixed 92% and 95% hinges, and bed count. Cutoffs are sensitivities, not estimated capacity thresholds. Multiply log demand coefficients by log(1.1) for a 10% increase. Hinge is the incremental slope above the cutoff. Multiple comparisons and small numbers of clusters limit inference. Quarterly ward occupancy is not hourly A&E utilisation or actual availability of appropriate beds; it can be endogenous.

### Interpretation guardrails

- Elapsed attendance duration is not queue-only time or clinical quality.
- Episode counts are not unique individuals.
- Disproportionate relative growth can occur under simple scaling; ratios share counts.
- The models are restrictive and not exhaustive competing explanations.
- Weekly aggregates cannot identify hourly overload, causality, diagnosis or clinical outcomes. Do not use synthetic trajectories as observed evidence.
- Report negative or inconclusive results as well as positive findings.

## Sources

- Public Health Scotland weekly A&E: https://www.opendata.nhs.scot/dataset/0d57311a-db66-4eaa-bd6d-cc622b6cbdfa/resource/a5f7ca94-c810-41b5-a7c9-25c18d43e5a4
- PHS beds (includes hospital location rows): https://www.opendata.nhs.scot/dataset/hospital-beds-information/resource/f272bb7d-5320-4491-84c1-614a2c064007
- PHS hospital lookup: https://www.opendata.nhs.scot/dataset/hospital-codes
- Existing analysis at commit 74cb4596521a420d30785ee9b221f1955bb08c5e: https://github.com/charlie9578/datalab-nhs-viz/tree/74cb4596521a420d30785ee9b221f1955bb08c5e/waiting-room/analysis

## Validation

Synthetic smoke test in original package passed. It checks band identities, probability sums, temporal holdout and the capacity join/regression, with temporary outputs discarded. Local execution environment could not resolve the PHS host. No substantive NHS result is implied by the smoke test. Review actual data coverage, schemas and charts before drawing conclusions. The notebook has no precomputed outputs.
