"""Flag unusually heavy A&E waiting-time tails relative to each site's recent weeks."""
import argparse
from pathlib import Path

import pandas as pd

from attendance_waits import HERE
from attendance_waits_weekly import ATTENDANCES, WAIT_FIELDS, load_weekly

WINDOW = "364D"
MIN_WEEKS = 40
PERCENTILE = .90


def add_baseline(site):
    site = site.set_index("date").copy()
    rolling = site[[ATTENDANCES, "over_4h_pct", "over_12_given_over_4_pct"]].rolling(
        WINDOW, closed="left", min_periods=MIN_WEEKS
    )
    thresholds = rolling.quantile(PERCENTILE)
    thresholds.columns = ["attendance_p90", "over_4h_p90", "conditional_tail_p90"]
    site = site.join(thresholds)
    site = site.dropna(subset=thresholds.columns)
    site["high_attendance"] = site[ATTENDANCES] > site.attendance_p90
    site["tail_alert"] = ((site.over_4h_pct > site.over_4h_p90)
                          & (site.over_12_given_over_4_pct > site.conditional_tail_p90))
    return site.reset_index()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("weekly_csv", type=Path)
    parser.add_argument("hospital_lookup_csv", type=Path)
    args = parser.parse_args()
    weekly = load_weekly(args.weekly_csv)
    lookup = pd.read_csv(args.hospital_lookup_csv).set_index("HospitalCode").HospitalName
    over4, over8, over12 = (weekly[WAIT_FIELDS[hours]] for hours in (4, 8, 12))
    valid = over12.ge(0) & over8.ge(over12) & over4.ge(over8) & weekly[ATTENDANCES].ge(over4)
    weekly = weekly.loc[valid].copy()
    weekly["over_12_given_over_4_pct"] = 100 * weekly[WAIT_FIELDS[12]] / weekly[WAIT_FIELDS[4]].where(
        weekly[WAIT_FIELDS[4]].gt(0))
    indicators = pd.concat([add_baseline(site) for _, site in weekly.groupby("TreatmentLocation")],
                          ignore_index=True)
    indicators["hospital"] = indicators.TreatmentLocation.map(lookup).fillna(indicators.TreatmentLocation)
    fields = ["hospital", "TreatmentLocation", "date", ATTENDANCES, "over_4h_pct", "over_8h_pct",
              "over_12h_pct", "over_12_given_over_4_pct", "attendance_p90", "over_4h_p90",
              "conditional_tail_p90", "high_attendance", "tail_alert"]
    indicators[fields].to_csv(HERE / "weekly-ae-tail-alerts.csv", index=False, float_format="%.6g")
    alerts = indicators.loc[indicators.tail_alert]
    print("All", len(indicators), "sites", indicators.hospital.nunique(), "alerts", len(alerts),
          "also high-volume", int(alerts.high_attendance.sum()))
    print(pd.crosstab(indicators.high_attendance, indicators.tail_alert))
    crosshouse = alerts[alerts.TreatmentLocation.eq("A111H")].sort_values("over_12h_pct", ascending=False)
    print(crosshouse[fields].head(5).round(2).to_string(index=False))


if __name__ == "__main__":
    main()
