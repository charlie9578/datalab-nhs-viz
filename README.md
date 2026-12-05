# The Waiting Room — Scotland's A&E

**There is a person behind every visit.**

[Explore The Waiting Room website](https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/index.html) · [Follow a week at Glasgow Royal Infirmary](https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/ward.html)

## The challenge

This project is being developed for [The Data Lab Community's 2026–27 Data Visualisation Competition — Telling Scotland's health story](https://thedatalab.com/data-visualisation-competition/), in partnership with Public Health Scotland.

The competition invites participants to use Scottish health data to uncover meaningful insights, communicate them through compelling visualisations and help inform better decisions about health and wellbeing. Its three principal dataset groups cover A&E attendances, unintentional injuries and community prescribing. This project focuses on A&E attendances and waiting times.

## The people behind the statistics

My goal is to bring to life the people behind the statistics. The primary audience for this project is data analysts and data scientists: people who regularly work with aggregate figures, distributions, performance indicators and targets.

Behind every number is a person with a complex and genuine life. They have families, friends, responsibilities, hopes and worries. Time spent waiting for care is time taken out of those lives, and the experience of receiving care can affect much more than the individual patient.

When we reduce waiting times, improve health outcomes or make healthcare more accessible, we are not simply improving a metric. We are making a meaningful difference to real people's lives. I want this visualisation to help reconnect the work of analysing data with the human experiences that give it purpose.

## From statistics to simulated people

Rather than presenting only aggregate charts, the project aims to build a realistic synthetic population using published NHS statistics and other open data. The intention is to work backwards from the observed statistics to plausible individual experiences, so that when those simulated experiences are aggregated, they reproduce the relevant published figures as closely as possible.

The visualisation currently explores this through:

- **The Waiting Room:** an interactive view of A&E attendances across Scotland from July 2007 to June 2026, showing the distribution of time spent in A&E through representative figures.
- **Glasgow Royal Infirmary replay:** a simulated week of individual A&E visits, with arrivals, departures and visit durations informed by published activity and demographic data.
- **Patient stories:** fictional individuals whose experiences before, during and after their A&E visits illustrate the wider human impact of healthcare.

The Glasgow replay uses a repeatable, seeded simulation. Its weekly attendance total and final duration-band counts reconcile with the published figures; arrival patterns and demographic characteristics are informed by the available aggregate distributions. Other details, including individual timings, names and personal circumstances, are simulated or fictional.

The objective is statistical fidelity alongside believable human stories, not the reconstruction of real patients' records. Matching the published totals does not establish that every simulated individual journey is representative or that all relationships between characteristics are known.

## Data and methodology

The project draws on:

- [Public Health Scotland — Monthly Accident and Emergency Activity and Waiting Times](https://www.opendata.nhs.scot/dataset/monthly-accident-and-emergency-activity-and-waiting-times)
- [Scottish Health and Social Care Open Data](https://www.opendata.nhs.scot/)
- [National Records of Scotland — Babies' First Names](https://www.nrscotland.gov.uk/publications/babies-first-names-2025/), used to inform the distribution of names in the simulated population.

Further information about data preparation, assumptions, estimates and reproducing the simulation is available in the [technical README](waiting-room/README.md) and [Glasgow Royal Infirmary source notes](waiting-room/simulation-data/glasgow-royal-infirmary-2026-06-01/README.md).

The people and personal stories depicted are fictional. The simulation is an illustrative data visualisation, not a clinical prediction tool or a record of actual individual patient journeys.

## Running locally

See the [technical README](waiting-room/README.md) for preparation and reproduction instructions. Once the browser bundle is available, open `waiting-room/dist/index.html` to explore the visualisation locally.
