# Remaining measures — editorial review only

This branch is not deployed. Source inspection [workflow](https://github.com/charlie9578/datalab-nhs-viz/actions/runs/48339757925) completed. Evidence and derived values in remaining-measures-evidence.json; no causal modelling.

## 1. Delayed discharge — strongest new material
PHS published bed-days: 542,204 (2019/20) to 705,952 (2025/26), +30.2%; 1,934 beds daily in 2025/26. Average delay among people discharged after a delay: 7 to 10 days. The 2020/21 value is not included in this selected series. Adult delayed discharge data are not restricted to the acute beds or specific patients shown in the occupancy chart. Do not subtract these numbers from acute headroom or infer a direct effect. Source links in evidence. A linked fictional discharge/admission story would make this useful in Act III.

## 2. Staffing — counterweight to simple explanations
R044 same 11 board aggregates with valid medical/dental and nursing WTEs, attendances and cost unit rates in 2019/20, 2022/23, 2023/24. Exclude Borders and Tayside for cost comparability, also Lothian because WTE missing in 2019/20. Medical/dental WTE 566.16 to 709.61, nursing 1365.03 to 1811.05. Visits per medical WTE 2155.8 to 1605.0, per nursing WTE 894.2 to 628.9. Annual average WTE allocation in Cost Book not actual productive hours, shift cover, skill mix, vacancies or patient complexity. Not Type 1-only. The 11-board cohort differs from the 12-board cost panel. Do not interpret as productivity, capacity at a given hour or proof staffing is adequate.

## 3–4. Inpatient flow
PHS quarterly stays file (not annual headline publication), Scotland and G107H rows, Emergency Inpatients, 2021Q2–2026Q1. Sum stays and total LOS by April–March financial year; calculate weighted mean = LOS/stays. All four quarters present and row means reconcile. Scotland 476,899 stays, 7.89 days in 2021/22 vs 490,612, 8.24 in 2025/26; 2022/23 mean 8.91. GRI 35,470 stays, 8.79 days vs 34,094, 9.85 days. Quarter-based sums differ from annual headline figures (e.g. 7.1 days emergency LOS in 2025/26 annual publication); quarterly/annual scope and counting are not interchangeable. Do not use as exact admission flow or current occupied bed-days; these stays are counted by period under source conventions and may extend over boundaries. 2021 pandemic baseline. Inspect PHS glossary/completeness and reconcile scope before publishing. https://publichealthscotland.scot/publications/acute-hospital-activity-and-nhs-beds-information-quarterly/acute-hospital-activity-and-nhs-beds-information-quarterly-quarter-ending-30-june-2026/official-data-release-information/

## 5. Population-adjusted demand
PHS Type 1 calendar-year attendance counts / ONS midyear resident population × 1000. 2018 254.35, 2025 254.08. Counts include visits by non-residents; crude rate not age-standardised or individual risk. Useful replacement for raw attendance growth, not an extra chart.

## 6. Cost in real terms
Use arithmetic mean of 12 monthly UK CPI all-items indices in corresponding April–March financial years. 2019/20 108.2417; 2023/24 131.675. 12-board nominal £154.42 to £263.99; latter £217.01 in 2019/20 prices (+40.5%). CPI is household price index, not NHS input cost deflator. No inference about efficiency or real healthcare resource volume.

## 7–9. Remaining data limits
Hourly arrival patterns already in simulation inputs for GRI June 2026; can illustrate typical within-week variation, not actual daily arrival bursts for selected week. Historical hourly series needs extraction and validation, and arrival count alone does not measure workload. PHS diagnostic waiting-time series covers key tests in planned care context, not linked A&E investigations; no reliable historical tests-per-attendance series verified. Published multiple attenders snapshot does not identify short-term unplanned same-condition returns; no Scottish historical reattendance trend verified. Retain diagnostic and return-visit mechanisms as hypotheses, with research evidence separately cited. No new source data inferred from missing fields.

## Editorial recommendation
Keep historical tail growth and stable demand (possibly per capita), one headroom comparison and delayed discharges, then move to the alternative-week interaction and people. Move staffing, costs, full profiles, repeat attendance and inpatient flow to expandable technical notes. Research context on changing referral pathways and diagnostic complexity is useful in Act II. This branch intentionally does not change main or the article.
