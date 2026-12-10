<div align="center">

<sub>THE DATA LAB · DATA VISUALISATION COMPETITION 2026–27</sub>

<h1>The Waiting Room</h1>

<h3>What nineteen years of Scotland’s A&amp;E data can tell us about emergency care — and what the numbers leave behind.</h3>

<p>An interactive data journalism feature by Charlie Plumley.</p>

<p><a href="https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/index.html"><strong>Read the competition entry →</strong></a>
&nbsp; · &nbsp;
<a href="https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/evidence.html">Evidence and methods</a>
&nbsp; · &nbsp;
<a href="https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/hospitals.html">Hospital explorer</a></p>

<a href="https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/stories.html">
  <img src="waiting-room/dist/story-images/aisha-after.webp" width="32%" alt="Aisha's son celebrates his birthday with a dinosaur cake">
  <img src="waiting-room/dist/story-images/jean-waiting.webp" width="32%" alt="Jean gives her house keys to her daughter Morag">
  <img src="waiting-room/dist/story-images/davie-care.webp" width="32%" alt="Callum rests his head on Alex's shoulder in A&E">
</a>

<sub>Aisha, Jean and Callum — three fictional lives, each interrupted by an attendance at A&amp;E.</sub>

</div>

---

## A statistic is only half the story

**We know how long people spend in A&E. We know far less from the published figures about what happens during that time.**

Scotland's four-hour standard is an important measure of emergency department performance. It measures the recorded time from arrival to admission, transfer or discharge, not simply the time spent waiting to see a clinician. That distinction matters when interpreting changes in the statistics.

The Waiting Room investigates how attendance durations changed between July 2007 and June 2026, explores possible contributors to longer attendances and considers what the available data cannot tell us. It combines statistical analysis, interactive visualisations, illustrated storytelling and personal reflection.

The project was motivated by my own experience of spending almost twelve hours in A&E before being diagnosed with blood clots in both lungs. It is not an argument against the four-hour standard: unnecessary delays can cause harm, and I would have preferred the same diagnosis sooner. Instead, the article asks how richer information could help us distinguish necessary care from avoidable delays and understand patient experiences and outcomes.

I created the project for [Telling Scotland's health story](https://thedatalab.com/data-visualisation-competition/), The Data Lab Community's 2026–27 Data Visualisation Competition. It is intended for the general public, patients, healthcare professionals, policymakers and the data community, with particular emphasis on the real people and lived experiences represented by aggregate statistics.

## Explore the project

| Resource | Description |
| :--- | :--- |
| **[The Waiting Room — competition entry](https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/index.html)** | The main interactive editorial article, combining national trends, hospital comparisons, evidence explorers, fictional stories and a personal account. Start here. |
| [Evidence and methods](https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/evidence.html) | Supplementary charts, cohort definitions, sources, sensitivity checks and methodological context. |
| [Hospital explorer](https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/hospitals.html) | Explore monthly activity and duration distributions at individual reporting sites, including a map and one-dot-per-attendance visualisation. |
| [Three illustrated stories](https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/stories.html) | Read the complete fictional stories of Aisha Khan, Jean McBride and Callum Ross independently of the article. |
| [Technical documentation](waiting-room/README.md) | Local use, data preparation, supporting analyses and documentation of earlier prototypes. |

## What the analysis finds

The figures below summarise selected findings from the article. Each uses its own stated reporting period, denominator and hospital cohort; they should not be interpreted as estimates from a single common population.

| Finding | Evidence and scope |
| :--- | :--- |
| Longer attendances became more common | The share exceeding four hours increased from **3.5% in July 2007 to 36.5% in June 2026** across 24 continuously reporting Type 1 site series. |
| The longest attendances grew fastest | Across those same 24 series, over-twelve-hour attendances rose from approximately **1 in 2,700 in 2008** (400 of 1,072,455) to **1 in 19 in 2025** (67,599 of 1,291,959). |
| Demand alone does not explain the change | Scotland's annual Type 1 attendance rate per resident was approximately 254 per 1,000 in both 2018 and 2025. Among 30 matched sites, the 2025 cross-site Pearson correlation between annual volume and the over-four-hour share was **r = 0.60**; the correlation between year-on-year monthly changes within sites was **r = 0.03** (2016–2025 comparison years, excluding 2020–2022). |
| Winter is not simply a question of more arrivals | In pooled matched-site months for 2023–2025, January averaged 3,415 daily attendances and 7.4% over twelve hours; May averaged 4,014 daily attendances and 3.9% over twelve hours. |
| Inpatient capacity is part of the picture | Between April–June 2021 and April–June 2026, acute bed occupancy and the share of attendances exceeding four hours both increased at **22 of 27 hospitals** examined. The relationship varies between hospitals and weakens after accounting for shared trends. |

These are descriptive findings, not estimates of causal effects. Changes in case mix, services, recording practices, staffing, capacity and short-term congestion may affect the observed relationships. A continuously reporting site series is not necessarily an unchanged physical hospital or service.

## How the story is visualised

- **Historical trends and equal-denominator comparisons:** stacked duration distributions, threshold comparisons and two grids of 2,700 dots illustrate the changing frequency of very long attendances.
- **Interactive evidence:** separate views explore demand over time, between hospitals, by season and by hour, alongside demographics, referral and discharge pathways, expenditure, staffing, inpatient beds and delayed discharge.
- **Reporting boundaries:** contrasting patient journeys demonstrate how similar overall hospital experiences may produce different recorded A&E durations depending on where the A&E attendance ends.
- **One hospital, one month:** 7,407 dots represent the published Type 1 episode counts for Glasgow Royal Infirmary in June 2026. Readers can highlight the duration bands in which the three fictional stories would appear.
- **What aggregate data cannot reveal:** two invented daily allocations preserve the same monthly totals but distribute long attendances differently; four invented ten-hour patient pathways demonstrate how the same total duration can contain different stages of care.

### One attendance, one dot

For Glasgow Royal Infirmary in June 2026, the four mutually exclusive duration bands reconcile to the published monthly total.

| Recorded time in A&E | Attendances |
| :--- | ---: |
| 4 hours or less | 3,889 |
| Over 4 to 8 hours | 2,426 |
| Over 8 to 12 hours | 925 |
| Over 12 hours | 167 |
| **Total** | **7,407** |

Source: [monthly narrative evidence and methodology](waiting-room/analysis/monthly-narrative-methodology.md).

The dots represent published counts rather than individual patient records. Aisha (82 minutes), Jean (approximately seven hours) and Callum (over twelve hours) are fictional characters; highlighting a dot shows where a visit of that duration would appear, not a match to an actual person.

| Aisha Khan | Jean McBride | Callum Ross |
| :--- | :--- | :--- |
| ![Aisha looking at a photograph of her son](waiting-room/dist/story-images/aisha-waiting.webp) | ![Jean with her daughter in A&E](waiting-room/dist/story-images/jean-waiting.webp) | ![Callum with his van keys in the waiting room](waiting-room/dist/story-images/davie-waiting.webp) |
| An injury threatens her son's birthday plans; prompt treatment gets her home in time. | A fall raises questions about her independence. | An unexpected admission brings his working day to a halt. |

[Read their full stories →](https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/stories.html)

## Data, methods and limitations

The analysis uses publicly available aggregate data. Monthly A&E comparisons use Public Health Scotland episode counts where the full duration distribution is required, with attendance category All and explicit matching and validity rules. Exclusive duration bands are calculated by subtracting nested cumulative counts. Contextual data retain their original reporting periods and definitions.

The analytical work includes cleaning and combining datasets, checking denominators and nested counts, matching hospital series, calculating population-adjusted rates, examining correlations and considering sensitivity to cohort selection.

| Source or evidence | Purpose |
| :--- | :--- |
| [PHS monthly A&E activity and waiting times](https://www.opendata.nhs.scot/dataset/monthly-accident-and-emergency-activity-and-waiting-times) | Activity, duration thresholds, demographics and attendance profiles |
| [PHS arrival timing data](https://www.opendata.nhs.scot/dataset/monthly-accident-and-emergency-activity-and-waiting-times/resource/022c3b27-6a58-48dc-8038-8f1f93bb0e78) | Published weekday/hour arrival counts |
| [PHS hospital beds information](https://www.opendata.nhs.scot/dataset/hospital-beds-information) | Staffed and occupied acute bed-days |
| [PHS NHS Costs Book](https://publichealthscotland.scot/healthcare-system/system-monitoring-accountability-and-quality-of-care/finance-within-the-nhs/costs-book/summary-of-changes/) | Expenditure, unit costs and related financial context |
| [PHS delayed discharges](https://publichealthscotland.scot/publications/delayed-discharges-in-nhs-scotland-annual/) | Delayed discharge and inpatient pressures |
| [Historical comparison methods](waiting-room/analysis/historical-comparison-methodology.md) · [evidence JSON](waiting-room/analysis/historical-comparison-evidence.json) | Historical cohorts, precise counts, demand correlations and matched comparisons |
| [Demand timing evidence](waiting-room/analysis/demand-timing-evidence.json) | Seasonal and hourly analysis |
| [Bed explorer evidence](waiting-room/analysis/bed-explorer-evidence.json) · [occupancy methods](waiting-room/analysis/bed-occupancy-methodology.md) | Hospital and quarter comparisons, occupancy and headroom |
| [Attendance profile methods](waiting-room/analysis/attendance-profile-methodology.md) · [cost and repeat attendance methods](waiting-room/analysis/cost-repeat-methodology.md) | Changes in attendance profiles, cost scope and repeat visits |
| [Monthly narrative methods](waiting-room/analysis/monthly-narrative-methodology.md) · [evidence JSON](waiting-room/analysis/monthly-narrative-evidence.json) | Glasgow monthly counts and illustrative allocations |
| [Further analysis and reproduction notes](waiting-room/analysis/README.md) | Supporting Python analyses, weekly sensitivity analyses and source requirements |

**Where the evidence ends:** the public data do not link individual attendances to clinical stages, patient outcomes or personal experiences. An attendance is not necessarily a distinct person. Neither the hypothetical daily allocations nor the fictional stories and pathways reconstruct observed journeys. No causal attribution or clinical prediction is claimed.

## What better reporting could make possible

The conclusion identifies three opportunities for Public Health Scotland, NHS boards and policymakers, alongside the existing four-hour standard:

1. Measure the stages of an attendance, including assessment, investigations, treatment and transfer after an admission decision.
2. Connect attendance duration with subsequent outcomes and patient-reported experiences, with appropriate privacy safeguards.
3. Put attendance volumes in the context of patient complexity, staffing and available capacity, including downstream beds.

These are proposals for improving reporting, not interventions whose effectiveness has been established by this analysis.

## Development and reproducibility

The project uses Python for data preparation and supporting analysis, and HTML, CSS, JavaScript, SVG and canvas for the browser-based article and explorers. The committed publication is a static site hosted on GitHub Pages.

| Repository location | Contents |
| :--- | :--- |
| [waiting-room/dist/](waiting-room/dist/) | Published article, interactive explorers, styles, scripts, data bundles and story illustrations |
| [waiting-room/analysis/](waiting-room/analysis/) | Supporting Python analysis, evidence snapshots and methodology |
| [waiting-room/publish_national.py](waiting-room/publish_national.py) | Rebuild the national explorer bundle using public PHS sources |
| [waiting-room/build_attendance_profile.py](waiting-room/build_attendance_profile.py) | Build attendance-profile aggregates from PHS extracts |
| [waiting-room/README.md](waiting-room/README.md) | Technical instructions and archived prototype documentation |

To view the committed publication locally, clone the repository and serve it from its root using Python 3:

```bash
git clone https://github.com/charlie9578/datalab-nhs-viz.git
cd datalab-nhs-viz
python -m http.server 8000
```

Open `http://localhost:8000/waiting-room/dist/index.html` in your browser. No new download or data rebuild is needed to read the committed article.

To regenerate the national explorer data bundle, run `python waiting-room/publish_national.py`. Some supporting analyses require separately downloaded source extracts and additional Python packages; see the linked technical and methodology notes. Public source data may be revised, so regenerated results are not guaranteed to reproduce the committed snapshot exactly. Rebuilding the national bundle alone does not regenerate all editorial charts.

The [commit history](https://github.com/charlie9578/datalab-nhs-viz/commits/main/) documents the iterative development of the project, including the transition from exploratory prototypes to the current article.

## AI-use declaration

AI, primarily OpenAI's ChatGPT, was used extensively as a collaborative tool throughout the project. This included supporting data preparation and analytical approaches, writing and refining code, designing visualisations, developing fictional patient narratives, generating accompanying illustrations, refining written content, and checking calculations, interpretations and accessibility.

I directed the project's concept, investigative questions, narrative structure and editorial decisions, using an iterative process of reviewing, challenging and refining outputs. My personal experience motivated the work and shaped its central message. Fictional narratives and AI-generated illustrations are not observed patient records.

The source code, evidence, methodology and development history are publicly available for review. Particular attention was paid to distinguishing observed data from illustrative examples, acknowledging analytical limitations and avoiding unsupported causal conclusions.

## Earlier prototype (archived)

The repository retains the original [weekly Glasgow Royal Infirmary replay](https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/ward.html), based on the week ending 7 June 2026. It contains 1,722 synthetic visits calibrated to the published weekly attendance total and duration bands. Its individual timings and stories are illustrative.

This is an earlier exploratory prototype, **not the current competition entry or the basis of the main article's analysis**. The current article uses observed aggregate counts and explicitly labelled illustrative examples, not simulated patient records. The replay's original data, calibration and local reproduction instructions remain available in the [weekly source notes](waiting-room/simulation-data/glasgow-royal-infirmary-2026-06-01/README.md) and [technical documentation](waiting-room/README.md).

## Attribution

Map boundaries: [UK-GeoJSON](https://github.com/martinjc/UK-GeoJSON), containing Ordnance Survey, Office for National Statistics and National Records of Scotland data © Crown copyright and database right 2016, licensed under the [Open Government Licence](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). The copyright year refers to the boundary source, not the A&E data. Postcode coordinates: [Postcodes.io](https://postcodes.io/). Data-specific sources and caveats are also provided alongside the charts.

---

<div align="center">

**Behind every attendance is a person whose life continues beyond the boundaries of our datasets. The purpose of improving healthcare statistics should always be to improve healthcare for those people.**

[Read The Waiting Room →](https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/index.html)

</div>
