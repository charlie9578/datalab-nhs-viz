# The Waiting Room — technical documentation

The current competition entry is the interactive editorial article in [`dist/index.html`](dist/index.html), not the original simulated waiting-room or weekly replay prototype. See the [project overview](../README.md) for the story, findings, AI-use declaration and public links.

## Read locally

The committed static publication can be read without rebuilding the data. From the repository root, run:

```bash
python -m http.server 8000
```

Open http://localhost:8000/waiting-room/dist/index.html. The supplementary pages are `dist/evidence.html` (evidence and methods), `dist/hospitals.html` (hospital explorer) and `dist/stories.html` (standalone fictional stories).

## Current article: data and analysis

- The national explorer uses the committed `dist/data.js` bundle covering July 2007–June 2026. From the repository root, run `python waiting-room/publish_national.py` to rebuild it using public PHS data, or use the original challenge extracts when available.
- `build_attendance_profile.py` regenerates the attendance-profile bundle; see [attendance profile methods](analysis/attendance-profile-methodology.md) for inputs and scope.
- The historical comparisons, demand timing, monthly Glasgow counts, bed analysis and other contextual results are documented in [analysis/](analysis/). The [historical comparison methods](analysis/historical-comparison-methodology.md) and [monthly narrative methods](analysis/monthly-narrative-methodology.md) describe the core comparisons and illustrative examples.
- The article uses observed aggregate counts; the three fictional stories and invented daily allocations and patient pathways are illustrations, not reconstructed patient records. No patient-level inference is claimed.
- Source-specific preparation may require downloaded CSVs, spreadsheets or other inputs not committed to GitHub. Public datasets may be revised. Rebuilding the explorer bundle does not automatically regenerate every static chart and narrative result.

## Legacy preparation and prototype notes

The following notes retain the original preparation and simulation details for historical reference. Some filenames and source requirements refer to local challenge extracts or earlier versions; they are not prerequisites for reading the current article.

### Original explorer data preparation

Run `python prepare.py` from this directory to rebuild the browser bundle from the repository’s A&E activity CSV, the included Scotland boundaries and the postcode coordinates. Run `python locate.py` to refresh postcode coordinates from Postcodes.io.

The bundle uses rows labelled `All` for attendance category. It sums multiple records for the same site, board, department type and month before computing shares, excludes returns without a hospital name and marks invalid shares as unavailable. The grouped bands use episode-level counts throughout. Site coordinates represent postcodes.

### Annual A&E costs

`ae_costs.csv` combines Audit Scotland exhibit 14 (2006/07–2008/09) with the downloaded R044 tables for 2009/10–2016/17, 2018/19–2019/20 and 2022/23–2023/24. Each row identifies its source and original hospital label. Grouped results are retained in the CSV with group scope. Matched cost records use April–March financial years. Costs are in cash prices per attendance; the monthly waiting-time counts come from the separate activity extract.

The Cost Book denominators and any available net expenditure are preserved in their own columns. A dash in the published unit-cost field is blank in the CSV. 2006/07 precedes the prototype timeline. The 2017/18 listing survives, but its R044 workbook and download ZIP could not be retrieved. The 2020/21, 2021/22 and 2024/25 Cost Book releases were summary-only. No later detailed hospital costs were sourced.

To reproduce the CSV, save Audit Scotland’s report as `nhs-audit-ae.pdf`, the NHS Open Data hospital-code lookup as `nhs-hospitals.csv`, and the R044 files as `nhs-d044-1920.xlsx`, `nhs-d044-2223.xlsx` and `nhs-d044-2324.xlsx` in a source directory. Save each archived workbook as `nhs-legacy-YYYY` with its original extension and put its archive URL in a matching `nhs-legacy-YYYY.url` text file. Use the financial year ending year for YYYY. The CSV lists these URLs. Run `python compile_costs.py <source-directory>` with openpyxl, pypdf and xlrd installed.



The original room visualisation uses a repeatable seat arrangement for each hospital as the month changes. Character variation uses the age and sex mix of attendances with recorded demographics for the same health board, department type and month. The age/sex profiles are assigned independently of waiting-time bands. Where no demographic breakdown is available, the figures are illustrative.

The original room showed the estimated average age and recorded female share for the board and department type, and estimated average time in A&E for the site where all four time bands are available. Estimates are weighted by attendance counts. Age uses band midpoints and assumes 82 years for the 75+ band. Time uses 2, 6, 10 and 14 hours for the four bands, including an assumed 14-hour average for visits over 12 hours. The female share excludes attendances with missing age or sex.


### Archived Glasgow Royal Infirmary ward replay

Open `dist/ward.html` and press Play. Pause or scrub by minute, use faster playback, or select a figure to follow their fictional visit. The initial view is Monday at 08:00, and Restart starts at midnight. The final departures may extend beyond Sunday.

Choose Meet Jean, Meet Aisha or Meet Callum for a first-person scene from their life before A&E. Continue to A&E starts the visit at reception. The replay runs between scenes at an accelerated pace, with longer waits taking longer to play, up to 22 seconds. Each scene opens in a dialog halfway through its stage. Leaving A&E uses the replay’s one-hour departure window, with the follow-up at the end. That illustrated hour starts after the recorded departure in the replay, so it does not count towards the visit duration. Click Skip to next scene during playback to go straight there, or use the completed scene buttons to reread a passage. The stories in `dist/ward-stories.js` use visit IDs from the seeded replay.

Run `python prepare_ward.py` to generate the bundled fictional visits from the Glasgow source extracts. The seeded generation allocates the exact weekly cohort and duration-band counts, and rounds the June weekday-hour profile and age-specific distributions to a cohort of that size. Dwell times within the published bands are illustrative, with the over-12-hour band sampled up to 24 hours. The individual reception and care timings are illustrative too. See the [Glasgow source notes](simulation-data/glasgow-royal-infirmary-2026-06-01/README.md) for provenance.

The ward tally counts encounters as they end. At the final departure, the time bands reconcile to the published week. Median times use the fictional event timestamps. The detailed tally also includes area deprivation sampled with sex conditional on age from the board-level profile.

The Meet buttons open the introductions in a dialog. At the end of each story, After leaving A&E opens an account of what happened next and highlights where the fictional visit’s total duration fits among the four published duration bands for Glasgow Royal Infirmary that week.

Gold dots mark about one in five other visitors. Select one to see a fictional first name, an age within their simulated age band and an individually written glimpse of everyday life. The 344 profiles in `dist/ward-glimpses.js` are keyed by visit ID and stay consistent when replaying the week.

The 231 profiles with an estimated birth year from 1974 onwards use [National Records of Scotland baby-name registrations](https://www.nrscotland.gov.uk/publications/babies-first-names-2025/). For each profile, the model takes the name frequencies for the two possible birth years where available and the sex category recorded in the simulation. It sums those probabilities within each estimated birth decade and sex group, then uses seeded systematic sampling to turn expected counts into whole people. Within each group, each assigned count is within one of its expected count. Common names can recur. The other 113 profiles use names chosen for the period. The registrations describe births across Scotland and serve as a proxy for the fictional ward population.

The ward timeline shows arrivals by hour as each person enters. The cohort is generated using the 168-cell June weekday-by-hour profile, scaled and rounded to the actual week's total.
