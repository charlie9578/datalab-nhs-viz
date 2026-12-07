# Three-act article additions

This editorial update uses the existing published data bundle and weekly Glasgow chart. No simulated patient outcome is presented as observed.

## Reproducible descriptive calculations

- Select Type 1 site/board/department series with valid integer nested episode counts in each of the 12 months of 2008 and 2025 (25 series). Sum episode-level counts, not NumberOfAttendancesAll. Compare rates for the cumulative >4, >8 and >12 hour thresholds before rounding. Totals: [[1084464,25809,1803,405],[1306960,454936,156380,67688]]; rate multipliers: 14.626215596693699, 71.96781638649423, 138.678617181177.
- Cross-site Pearson r = 0.5184804186693651, using 2025 annual episode volume and annual >4h share, equally weighted site series.
- Same-site, same-calendar-month year-on-year pairs: 2100; 2016–2025, omit 2020, 2021 and 2022 comparisons to avoid either year being 2020 or 2021; valid nested episode counts at both dates. Pearson r between log volume ratio and change in >4h proportion = 0.04822888744079307. This is descriptive, not a causal model or an adjusted within-site regression.
- Source data bundle commit: 731926744bc42482e24bf81e25c4c90cc85a964e; the bundle uses AttendanceCategory All, and reporting/coverage changes remain possible despite matched series. If the data bundle is updated, regenerate static summaries with the same definition and check the annual cohort.

## Alternative weekly reconstructions

Each scenario uses 246 synthetic arrivals per day and daily allocations of the four observed weekly bands (959, 559, 189, 15). Over-8 counts are deliberately assigned to days; distribute the 15 over-12 cases proportionally to those counts by largest remainder. Allocate the 559 4–8h cases in proportion to remaining daily capacity; use the remainder for 0–4h. Each day sums to 246 and every scenario column sums to the corresponding published weekly count. A separate illustrative ten-hour visit has different assumed stage durations. These are not queueing models, fit to staffing or bed data, or claims about actual Glasgow arrivals. The interaction tests the accounting identities and makes information loss visible. Existing patient replay and individual stories are unchanged.

Research is linked in the article. The first-person account is distinct from the fictional Glasgow cohort and does not infer that a longer attendance was necessary or that clinicians deliberately disregarded a target.

The surge scenario also contains a separate deterministic hourly flow example. Both patterns receive 120 arrivals over 12 hours with capacity of 10 per hour. The backlog recurrence starts at zero and uses max(0, previous backlog + arrivals - capacity). Steady demand produces no backlog; the four-hour burst of 15 arrivals/hour produces a peak of 20, and the subsequent four hours of five arrivals/hour clear it. This model is not fitted to the published Glasgow duration distribution.
