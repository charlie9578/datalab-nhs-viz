# Glasgow Royal Infirmary A&E, 1–7 June 2026

Public Health Scotland source extracts for hospital G107H, Type 1, NHS Greater Glasgow and Clyde (S08000031). The weekly cohort is defined by arrival in the week ending Sunday 7 June. Both activity extracts select attendance category All. The CSVs retain the original columns and values.

| File | Coverage | Source |
|---|---|---|
| `weekly-activity.csv` | Glasgow Royal Infirmary, week ending 7 June 2026 | [Weekly extract ending 22 November 2026](https://www.opendata.nhs.scot/dataset/0d57311a-db66-4eaa-bd6d-cc622b6cbdfa/resource/a5f7ca94-c810-41b5-a7c9-25c18d43e5a4/download/weekly_ae_activity_20261122.csv) |
| `monthly-activity.csv` | Glasgow Royal Infirmary, June 2026 | [Monthly activity extract through October 2026](https://www.opendata.nhs.scot/dataset/997acaa5-afe0-49d9-b333-dcf84584603d/resource/37ba17b1-c323-492c-87d5-e986aae9ab59/download/monthly_ae_activity_202610.csv) |
| `arrival-hour-by-weekday.csv` | Glasgow Royal Infirmary, June 2026, 168 weekday and hour combinations | [Arrival profile extract through July 2026](https://www.opendata.nhs.scot/dataset/997acaa5-afe0-49d9-b333-dcf84584603d/resource/022c3b27-6a58-48dc-8038-8f1f93bb0e78/download/opendata_monthly_ae_when_202607.csv) |
| `referral-by-age.csv` | Glasgow Royal Infirmary, June 2026 | [Referral extract through September 2026](https://www.opendata.nhs.scot/dataset/997acaa5-afe0-49d9-b333-dcf84584603d/resource/235407ca-1676-472e-9e4d-6e7230934a95/download/opendata_monthly_ae_referral_202609.csv) |
| `discharge-by-age.csv` | Glasgow Royal Infirmary, June 2026 | [Discharge extract through October 2026](https://www.opendata.nhs.scot/dataset/997acaa5-afe0-49d9-b333-dcf84584603d/resource/c4622324-f59c-4011-a67b-83b59c59ca94/download/opendata_monthly_ae_discharge_202610.csv) |
| `board-demographics.csv` | NHS Greater Glasgow and Clyde, all Type 1 departments, June 2026 | [Demographics extract through September 2026](https://www.opendata.nhs.scot/dataset/997acaa5-afe0-49d9-b333-dcf84584603d/resource/6abbf8e4-e4e0-4a56-a7b9-f7c7b4171ff3/download/opendata_monthly_ae_demographics_202609.csv) |
| `hospital.csv` | Official site and board codes | [Hospital lookup](https://www.opendata.nhs.scot/dataset/hospital-codes) |

## Calibration checks

The exact weekly target is 1,722 visits. The four mutually exclusive duration bands are 959 within four hours, 559 over four through eight, 189 over eight through 12, and 15 over 12. These are total visit durations from arrival to admission, transfer or discharge.

The June activity, arrival, referral and discharge files each account for 7,407 hospital attendances. The June board demographic extract represents 30,298 attendances across the board's Type 1 departments. For an expected typical week, divide each June arrival cell by the number of occurrences of its weekday before scaling to 1,722. Use the hospital-specific age distributions from the referral and discharge breakdowns to weight profiles and the board's sex-by-age mix where records allow. Retain missing categories. Referral source does not measure mode of transport. The public files do not link those profiles to weekly durations or to specific visits.

Source data are published under the UK Open Government Licence.
