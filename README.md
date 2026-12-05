<div align="center">

<sub>THE DATA LAB · DATA VISUALISATION COMPETITION 2026–27</sub>

<h1>The Waiting Room</h1>

<h3>There is a person behind every visit.</h3>

<p>An interactive exploration of Scotland’s A&amp;E departments,<br>
where published statistics become individual human experiences.</p>

<p>
  <a href="https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/index.html"><strong>Enter The Waiting Room →</strong></a>
  &nbsp; · &nbsp;
  <a href="https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/ward.html">Experience a week in A&amp;E</a>
</p>

<a href="https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/ward.html">
  <img src="waiting-room/dist/story-images/jean-home.webp" width="32%" alt="Jean at her kitchen table with a crossword">
  <img src="waiting-room/dist/story-images/aisha-home.webp" width="32%" alt="Aisha and her son planning his dinosaur birthday cake">
  <img src="waiting-room/dist/story-images/davie-van.webp" width="32%" alt="Davie photographing his lunch in his van">
</a>

<sub>Jean, Aisha and Davie — three fictional lives, each interrupted by a visit to A&amp;E.</sub>

</div>

---

## A statistic is only half the story

A four-hour wait is a data point. It is also four hours of someone's life.

For Jean, it is time spent wondering whether she will still be able to live independently. For Aisha, prompt treatment means she can be home for her son's birthday. For Davie, it is a working day that ends very differently from how it began.

As data analysts and data scientists, we are accustomed to working with counts, percentages, distributions and performance targets. Aggregation is essential to understanding a healthcare system, but it can also distance us from the individual lives those figures describe.

I created **The Waiting Room** to bring those lives back into view. My aim is to help people working with data see that behind every observation is a person with a complex life of their own, and that reducing waiting times or improving health outcomes means more than moving a number in the right direction. It means making a difference to someone.

The project combines the analytical discipline of working with real statistics with the emotional immediacy of following a person's story.

## Two ways to explore Scotland’s A&E

### 01 — Step inside the waiting room

**July 2007 – June 2026 · Scotland-wide**

Explore nearly nineteen years of A&E activity, move between hospitals and months, and see how the distribution of time spent in A&E changes. Instead of viewing a percentage in isolation, see it represented by people in a waiting room. Their jumper colours reflect the published duration bands.

A map offers a wider view of differences between hospitals, while the underlying statistics remain available for closer examination.

[Explore the national visualisation →](https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/index.html)

### 02 — Spend a week at Glasgow Royal Infirmary

**1–7 June 2026 · 1,722 simulated visits**

Follow a week of A&E activity as it unfolds, from the first arrivals to the final departures. Pause the replay, explore the individual visitors and watch the attendance statistics accumulate as their visits come to an end.

Some visitors have a small glimpse of their everyday life; three have extended, illustrated stories that follow them from before their arrival to what happens after they leave.

| Jean McBride | Aisha Khan | Davie Ross |
| :--- | :--- | :--- |
| ![Jean and her daughter in A&E](waiting-room/dist/story-images/jean-waiting.webp) | ![Aisha looking at a photograph of her son in his party hat](waiting-room/dist/story-images/aisha-waiting.webp) | ![Davie with his van keys in the waiting room](waiting-room/dist/story-images/davie-waiting.webp) |
| A fall raises questions about her independence. | An injury threatens her son's birthday plans; timely care gets her home in time. | An unexpected admission brings his working day to a halt. |

Their stories are fictional, but the statistics within which they unfold are real.

[Start the Glasgow replay and meet the people →](https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/ward.html)

---

## Rebuilding the people behind the numbers

The central methodological idea is to reverse the usual process of aggregation.

Rather than beginning with individual patient records and summarising them into statistics, I begin with published NHS and other open data and construct a synthetic population whose collective characteristics reproduce those statistics.

<div align="center">

**Published statistics → Calibrated synthetic visits → Individual experiences → Reconstructed statistics**

</div>

The simulation is designed to be reproducible, using seeded generation and calibration against the available distributions. It draws on observed attendance volumes, time in A&E, arrival patterns, age, sex and other published characteristics. Additional open data, including Scottish birth-name registrations, helps make the fictional population feel grounded in the place and generations it represents.

### Does the simulation reproduce the data?

For the week ending 7 June 2026 at Glasgow Royal Infirmary, the published activity figures provide an exact calibration target. The simulation is constructed to match the total attendance count and all four mutually exclusive visit-duration bands.

| Total time in A&E | Published attendances | Simulated visits |
| :--- | ---: | ---: |
| Up to 4 hours | 959 | 959 |
| Over 4 to 8 hours | 559 | 559 |
| Over 8 to 12 hours | 189 | 189 |
| Over 12 hours | 15 | 15 |
| **Total** | **1,722** | **1,722** |

*Source: [Public Health Scotland weekly activity extract and calibration notes](waiting-room/simulation-data/glasgow-royal-infirmary-2026-06-01/README.md). Time in A&E is measured from arrival until admission, transfer or discharge, rather than time waiting to be seen.*

The challenge extends beyond matching a single set of totals. The goal is for the simulated population to reflect the wider statistical characteristics of the available data, while giving each individual a believable life.

### Where the evidence ends

Statistical consistency is not the same as knowing what happened to a particular patient. The open datasets do not identify people or provide all the joint distributions necessary to reconstruct actual individual journeys.

- **Matched exactly:** the weekly attendance total and visit-duration band counts.
- **Informed by the data:** arrival patterns and demographic, referral and discharge profiles, using distributions at the available geographic and temporal levels.
- **Illustrative or fictional:** individual event timings within published bands, stages of care, personal circumstances and stories.

The match in the table is a calibration check, not independent validation of every individual journey or of a clinical prediction model. The simulation is intended for exploration and storytelling, not patient-level inference.

## The competition

The Waiting Room is being developed for **[Telling Scotland's health story](https://thedatalab.com/data-visualisation-competition/)**, The Data Lab Community's 2026–27 Data Visualisation Competition, in partnership with Public Health Scotland.

The challenge is to find a meaningful insight in Scottish health data and communicate it through a compelling visual story. Participants can explore datasets covering A&E attendances, unintentional injuries and community prescribing.

My entry focuses on A&E activity and the human significance of the numbers used to describe it.

## Explore the evidence

| Resource | What it contributes |
| :--- | :--- |
| [Public Health Scotland — A&E activity and waiting times](https://www.opendata.nhs.scot/dataset/monthly-accident-and-emergency-activity-and-waiting-times) | Published activity, duration and demographic statistics |
| [Glasgow Royal Infirmary source extracts](waiting-room/simulation-data/glasgow-royal-infirmary-2026-06-01/README.md) | The weekly replay's source data, provenance and calibration targets |
| [National Records of Scotland — Babies' First Names](https://www.nrscotland.gov.uk/publications/babies-first-names-2025/) | Name frequencies used to inform the fictional population |
| [Technical documentation](waiting-room/README.md) | Data preparation, simulation methodology, assumptions and local reproduction |

The browser-based visualisation can be explored locally by preparing the data bundle as described in the technical documentation and opening `waiting-room/dist/index.html`. All depicted people and personal stories are fictional.

---

<div align="center">

**Better statistics should ultimately mean better lives.**

[Enter The Waiting Room →](https://charlie9578.github.io/datalab-nhs-viz/waiting-room/dist/index.html)

</div>
