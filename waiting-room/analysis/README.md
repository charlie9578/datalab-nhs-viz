# Acute beds and A&E waits in Scotland

The panel joins quarterly Public Health Scotland **All Acute** staffed and occupied bed-days to Type 1 emergency department activity from April 2021 to June 2026. The join uses hospital name and postcode from the official hospital lookup, then hospital code and calendar quarter. Three paediatric sites lack matching All Acute rows and are excluded. The resulting panel contains 27 hospitals observed in each of 21 quarters.

- Acute occupancy is occupied acute bed-days divided by staffed acute bed-days.
- Average unoccupied staffed acute beds are average staffed acute beds minus average occupied acute beds.
- The four-hour share uses all attendances. The 12-hour share uses episode-level attendances.
- The first panel of the chart is an unweighted comparison across hospital-quarters. The second plots residuals after adjusting both axes for hospital, calendar quarter and log attendance counts. The script also reports hospital-clustered standard errors, attendance-weighted estimates and sensitivity checks.
- These quarter-level models do not distinguish waiting for assessment from waiting for a ward bed, identify which beds were usable when needed, or estimate a causal effect.

## Reproduce

With Python, pandas, numpy and matplotlib installed, download the two source CSVs and run:

```text
python acute_beds.py <beds_csv> <hospitals_csv>
```

The script reads the repository's `data/A&E/Level_1_Activity.csv` and regenerates `hospital-quarter.csv` and `acute-beds-and-ae-waits.png`. The bed extract used for this analysis ends in June 2026.

- [PHS acute staffed and occupied beds](https://www.opendata.nhs.scot/dataset/hospital-beds-information/resource/f272bb7d-5320-4491-84c1-614a2c064007)
- [PHS hospital codes](https://www.opendata.nhs.scot/dataset/hospital-codes)
- [PHS A&E activity and waiting times](https://www.opendata.nhs.scot/dataset/monthly-accident-and-emergency-activity-and-waiting-times)

## Attendance volume and waits by hospital

Run `python attendance_waits.py` to generate the hospital-level estimates and plot from the repository's monthly Type 1 A&E data. Each hospital has its own regression of the over-four-hour share on log attendances per calendar day, with calendar year and month-of-year effects. The coefficient is reported for a 10% rise in daily attendance. Approximate 95% intervals use Newey–West errors with up to six calendar months of autocorrelation. The intervals are descriptive and are not adjusted for testing across multiple hospitals.

The main sample runs from January 2015 to June 2026, excluding 2020 and 2021, and requires at least 48 observations. The results include a 2022-onward sensitivity estimate, same-month year-over-year correlations and a 2019-to-2025 annual comparison. These are associations. They do not measure peak-hour arrivals, changing case mix, staffing or bed capacity.

## Separate attendance estimates for each hospital and year

Run `python attendance_waits_annual.py` to regenerate the annual CSV and heatmap. The model is fitted separately for each Type 1 hospital using complete calendar years from 2015 to 2025. Each hospital has its own baseline and attendance slope for each year, with month-of-year effects shared across that hospital's years. A slope describes the difference in the over-four-hour share associated with 10% more attendances per day within that year. The CSV also gives the unadjusted within-year correlation, annual counts and rates, and changes from the previous year.

The heatmap uses approximate HC3 intervals as a descriptive guide. They do not adjust for serial correlation or multiple comparisons. Each yearly slope is informed by 12 months, so estimates can be unstable, particularly where attendance barely varies. The colour scale clips the largest slopes at the 95th percentile of absolute values. The CSV retains their full values. The pandemic years are included and results are also summarized with 2020 and 2021 excluded.

## Weekly peaks and non-linearity

Run `python attendance_waits_weekly.py <weekly_csv> <hospitals_csv>`. The script uses the Scottish weekly A&E extract ending 22 November 2026 and the hospital-code lookup listed above. The analysis starts with the first full week following the May 2023 change to assigning weeks by arrival date. It fits separate regressions for each Type 1 hospital and each of the 4-, 8- and 12-hour thresholds.

The exposure is weekly attendance relative to that site's median weekly attendance in the same calendar year. The model adjusts for year and month of year and allows a slope change at the site's 80th percentile of relative volume. The breakpoint is a descriptive comparison of busy weeks, with no clinical interpretation as a capacity threshold. Slopes are expressed per 10% higher volume. Approximate intervals use errors allowing for correlation over four weekly lags and no multiple-comparison adjustment. The CSV includes the median, 90th percentile, largest recorded week and waiting-time shares at that peak.

- [PHS weekly A&E dataset and definitions](https://www.opendata.nhs.scot/dataset/weekly-accident-and-emergency-activity-and-waiting-times)
- [22 November 2026 extract](https://www.opendata.nhs.scot/dataset/0d57311a-db66-4eaa-bd6d-cc622b6cbdfa/resource/a5f7ca94-c810-41b5-a7c9-25c18d43e5a4)

## Detecting unusually heavy weekly tails

Run `python attendance_waits_tails.py <weekly_csv> <hospitals_csv>` using the same public inputs as the weekly volume analysis. The script emits `weekly-ae-tail-alerts.csv`. It flags a week when both the share of visits exceeding four hours and the share of those long visits exceeding 12 hours are strictly above their respective site-specific 90th percentiles, calculated using only the previous 364 days with at least 40 valid weekly observations per measure. The high-attendance flag applies the same rule to volume.

These flags indicate unusual observed A&E durations. The cutoffs are descriptive, unadjusted for season and sensitive to small denominators. A rolling threshold follows recent conditions, so a persistently congested hospital can stop triggering alerts even if long waits remain common. The rule was not calibrated against observed staffed A&E capacity, boarding or ward transfers.
