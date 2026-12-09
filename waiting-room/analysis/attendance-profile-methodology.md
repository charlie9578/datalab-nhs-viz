# Historical attendance profiles in Act I

Run from the repository root:

    python waiting-room/build_attendance_profile.py

Or supply local PHS CSV extracts using --activity, --demographics, --referral, --destination. The output is waiting-room/dist/attendance-profile.js. The generator uses official resource metadata to obtain current CSV URLs. Historical revisions may alter regenerated values; the committed October 2026 extract includes source URLs and hashes. The extraction completed in [GitHub Actions](https://github.com/charlie9578/datalab-nhs-viz/actions/runs/48333663423).

Scope: calendar years 2018–2025, Scotland Type 1, territorial board rows (demographics) or individual treatment location rows (other files), AttendanceCategory All where applicable. Counts are visits, not distinct people. The generator checks unique keys, positive annual totals, full year month coverage, nested four-hour counts and source denominator identities. The committed output additionally passed the cross-source annual total check in all eight years. Unknown categories are included in the denominator, not silently redistributed. Deprivation is an area measure. The results do not use the smaller matched-site 2008–2025 cohort above the profile section.

The four sources have identical annual counts in this extraction, but these are separate aggregates, not patient-level links. No duration by age, sex, deprivation, referral or discharge destination is inferred. Coding and coverage may change; the introduction of planned activity in reporting and changes to referral pathways affect interpretation. The headline chart highlights one category per field; the expandable chart shows each category's annual share and source denominator. The view was tested by executing the JavaScript against a simulated DOM and clicking all six controls; a live browser and responsive visual review remain necessary.
