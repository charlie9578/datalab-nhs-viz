"""Test for a steeper attendance–wait association in a hospital's busiest weeks."""
import argparse
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

from attendance_waits import HERE

ATTENDANCES = "NumberOfAttendancesEpisode"
WAIT_FIELDS = {4: "NumberOver4HoursEpisode", 8: "NumberOver8HoursEpisode",
               12: "NumberOver12HoursEpisode"}


def load_weekly(path):
    data = pd.read_csv(path)
    dates = pd.to_datetime(data.WeekEndingDate.astype(str), format="%Y%m%d")
    weekly = data.loc[data.DepartmentType.eq("Type 1") & data.AttendanceCategory.eq("All")
                      & dates.ge("2023-05-14") & dates.le("2026-11-22")].copy()
    weekly["date"] = dates
    weekly = weekly[weekly.TreatmentLocation.str.fullmatch(r"[A-Z]\d{3}[A-Z]", na=False)]
    if weekly.duplicated(["TreatmentLocation", "date"]).any():
        raise ValueError("Non-unique site-week")
    weekly = weekly.loc[weekly[ATTENDANCES].gt(0)].copy()
    weekly["year"] = weekly.date.dt.year
    weekly["month"] = weekly.date.dt.month
    for hours, field in WAIT_FIELDS.items():
        weekly[f"over_{hours}h_pct"] = (100 * weekly[field] / weekly[ATTENDANCES]).where(
            weekly[field].between(0, weekly[ATTENDANCES]))
    return weekly.sort_values(["TreatmentLocation", "date"])


def model(site, hours):
    response = f"over_{hours}h_pct"
    site = site.dropna(subset=[response]).copy()
    year_median = site.groupby("year")[ATTENDANCES].transform("median")
    # Express demand relative to each site's own calendar-year median.
    site["relative_volume"] = np.log(site[ATTENDANCES] / year_median) / np.log(1.1)
    threshold = site.relative_volume.quantile(.8)
    high_volume = (site.relative_volume - threshold).clip(lower=0)
    controls = np.column_stack([np.ones(len(site)),
                                pd.get_dummies(site.year, drop_first=True, dtype=float),
                                pd.get_dummies(site.month, drop_first=True, dtype=float)])
    x = np.column_stack([site.relative_volume, high_volume, controls])
    y = site[response].to_numpy()
    beta, _, rank, _ = np.linalg.lstsq(x, y, rcond=None)
    if rank < x.shape[1]:
        raise ValueError(f"Rank-deficient model for {site.TreatmentLocation.iloc[0]}")
    score = x * (y - x @ beta)[:, None]
    meat = score.T @ score
    dates = site.date.to_numpy(dtype="datetime64[D]")
    for lag in range(1, 5):
        target_dates = dates + np.timedelta64(7 * lag, "D")
        targets = np.searchsorted(dates, target_dates)
        available = np.flatnonzero(targets < len(dates))
        exact = available[dates[targets[available]] == target_dates[available]]
        cross = score[targets[exact]].T @ score[exact]
        meat += (1 - lag / 5) * (cross + cross.T)
    bread = np.linalg.pinv(x.T @ x)
    se = np.sqrt((bread @ meat @ bread)[1, 1] * len(y) / (len(y) - rank))
    peak = site.loc[site[ATTENDANCES].idxmax()]
    return dict(
        hours=hours, weeks=len(site), median_weekly_attendances=site[ATTENDANCES].median(),
        p90_weekly_attendances=site[ATTENDANCES].quantile(.9),
        peak_weekly_attendances=peak[ATTENDANCES], peak_week_ending=peak.date.date().isoformat(),
        over_threshold_pct_at_peak=peak[response],
        upper_quintile_volume_pct_above_year_median=100 * (1.1**threshold - 1),
        lower_slope_pp_per_10pct=beta[0], upper_slope_pp_per_10pct=beta[0] + beta[1],
        slope_difference_pp=beta[1], difference_ci_low=beta[1] - 1.96 * se,
        difference_ci_high=beta[1] + 1.96 * se,
    )


def draw(results):
    rows = results[results.hours.eq(4)].sort_values("slope_difference_pp")
    y = np.arange(len(rows))
    fig, ax = plt.subplots(figsize=(10, 8.5), layout="constrained")
    ax.axvline(0, color="#88969b", lw=1)
    ax.hlines(y, rows.difference_ci_low, rows.difference_ci_high, color="#83a6b4", lw=1.3)
    ax.scatter(rows.slope_difference_pp, y, color="#21667b", s=22, zorder=3)
    ax.set_yticks(y, rows.hospital, fontsize=8)
    ax.set_title("Do A&E waits rise faster in the busiest weeks?", loc="left", weight="bold")
    ax.set_xlabel("Extra rise in over-four-hour share per 10% higher attendance\n"
                  "above each hospital’s 80th percentile of relative weekly volume (percentage points)")
    ax.spines[["top", "right", "left"]].set_visible(False)
    ax.tick_params(axis="y", length=0)
    fig.savefig(HERE / "weekly-ae-volume-and-waits.png", dpi=165)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("weekly_csv", type=Path)
    parser.add_argument("hospital_lookup_csv", type=Path)
    args = parser.parse_args()
    weekly = load_weekly(args.weekly_csv)
    lookup = pd.read_csv(args.hospital_lookup_csv).set_index("HospitalCode").HospitalName
    results = pd.DataFrame([
        {"hospital_code": code, "hospital": lookup.get(code, code), **model(site, hours)}
        for code, site in weekly.groupby("TreatmentLocation")
        if len(site) >= 150
        for hours in WAIT_FIELDS
        if site[f"over_{hours}h_pct"].notna().sum() >= 150
    ]).sort_values(["hours", "hospital"])
    results.to_csv(HERE / "weekly-ae-volume-and-waits.csv", index=False, float_format="%.6g")
    for hours, group in results.groupby("hours"):
        print(hours, "h:", len(group), "sites,", group.weeks.sum(), "weeks,",
              group.slope_difference_pp.gt(0).sum(), "positive,",
              group.difference_ci_low.gt(0).sum(), "intervals above zero,",
              group.difference_ci_high.lt(0).sum(), "intervals below zero")
        print(group[["lower_slope_pp_per_10pct", "upper_slope_pp_per_10pct",
                     "slope_difference_pp"]].median().round(3).to_dict())
    columns = ["hospital", "hours", "median_weekly_attendances", "p90_weekly_attendances",
               "peak_weekly_attendances", "peak_week_ending", "over_threshold_pct_at_peak",
               "lower_slope_pp_per_10pct", "upper_slope_pp_per_10pct",
               "slope_difference_pp", "difference_ci_low", "difference_ci_high"]
    print(results.loc[results.hospital.str.contains("Crosshouse|Inverclyde|Borders|Ninewells"), columns]
          .round(2).to_string(index=False))
    draw(results)


if __name__ == "__main__":
    main()
