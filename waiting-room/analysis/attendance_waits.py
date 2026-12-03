"""Estimate each hospital's own monthly association between attendance and long visits."""
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
ACTIVITY = HERE.parent.parent / "data-viz-2026/data/A&E/Level_1_Activity.csv"


def adjusted_slope(frame):
    """Percentage-point change per 10% higher daily attendance, with HAC errors."""
    x = np.column_stack([
        np.ones(len(frame)),
        frame.log_daily_attendances,
        pd.get_dummies(frame.month.dt.month, drop_first=True, dtype=float),
        pd.get_dummies(frame.month.dt.year, drop_first=True, dtype=float),
    ])
    y = frame.over_4h_pct.to_numpy()
    beta = np.linalg.lstsq(x, y, rcond=None)[0]
    scores = x * (y - x @ beta)[:, None]
    meat = scores.T @ scores
    periods = frame.month.astype("int64").to_numpy()
    for lag in range(1, 7):
        positions = np.searchsorted(periods, periods + lag)
        source = np.flatnonzero(positions < len(periods))
        target = positions[source]
        exact = periods[target] - periods[source] == lag
        cross = scores[target[exact]].T @ scores[source[exact]]
        meat += (1 - lag / 7) * (cross + cross.T)
    bread = np.linalg.pinv(x.T @ x)
    se = np.sqrt((bread @ meat @ bread)[1, 1] * len(y) / (len(y) - x.shape[1]))
    return beta[1] * np.log(1.1), se * np.log(1.1)


def load_monthly():
    visits = pd.read_csv(ACTIVITY)
    visits = visits.loc[
        visits.DepartmentType.eq("Type 1") & visits.AttendanceCategory.eq("All")
        & visits.HospitalName.notna()
    ].copy()
    visits["hospital"] = visits.HospitalName.str.strip()
    visits["month"] = pd.PeriodIndex(visits.Month.astype(str), freq="M")
    visits = visits.rename(columns={"NumberOfAttendancesAll": "attendances",
                                    "NumberOver4HoursAll": "over_4h"})
    valid = visits.over_4h.between(0, visits.attendances)
    visits.loc[~valid, "over_4h"] = np.nan
    monthly = visits.groupby(["hospital", "HBName", "month"], as_index=False).agg(
        attendances=("attendances", "sum"), over_4h=("over_4h", lambda values: values.sum(min_count=len(values)))
    )
    monthly = monthly.loc[monthly.attendances.gt(0) & monthly.over_4h.notna()].copy()
    monthly["attendances_per_day"] = monthly.attendances / monthly.month.dt.days_in_month
    monthly["log_daily_attendances"] = np.log(monthly.attendances_per_day)
    monthly["over_4h_pct"] = 100 * monthly.over_4h / monthly.attendances

    return monthly


def main():
    monthly = load_monthly()

    # Restrict the headline to 2015 onward and omit the first two pandemic years.
    headline = monthly.loc[(monthly.month >= "2015-01")
                          & ~monthly.month.dt.year.isin([2020, 2021])]
    summaries = []
    for (hospital, board), series in headline.groupby(["hospital", "HBName"]):
        series = series.sort_values("month")
        if len(series) < 48 or series.month.dt.month.nunique() < 12:
            continue
        prior = series[["month", "log_daily_attendances", "over_4h_pct"]].copy()
        prior["month"] += 12
        pairs = series.merge(prior, on="month", suffixes=("", "_prior"), validate="one_to_one")
        yoy_volume = pairs.log_daily_attendances - pairs.log_daily_attendances_prior
        yoy_wait = pairs.over_4h_pct - pairs.over_4h_pct_prior
        coef, se = adjusted_slope(series)
        recent = series.loc[series.month >= "2022-01"]
        recent_coef = adjusted_slope(recent)[0] if len(recent) >= 36 else np.nan
        annual = series.assign(year=series.month.dt.year).groupby("year").agg(
            months=("month", "size"), attendances=("attendances", "sum"), over_4h=("over_4h", "sum")
        )
        annual = annual.loc[annual.months.eq(12)]
        change = {}
        if {2019, 2025}.issubset(annual.index):
            early, late = annual.loc[2019], annual.loc[2025]
            change = dict(attendance_change_2019_to_2025_pct=100 * (late.attendances / early.attendances - 1),
                          over_4h_change_2019_to_2025_pp=100 * (
                              late.over_4h / late.attendances - early.over_4h / early.attendances))
        summaries.append(dict(
            hospital=hospital, board=board, months=len(series), first_month=str(series.month.min()),
            last_month=str(series.month.max()), mean_attendances_per_day=series.attendances_per_day.mean(),
            raw_r=series.attendances_per_day.corr(series.over_4h_pct),
            same_month_yoy_pairs=len(pairs), same_month_yoy_r=yoy_volume.corr(yoy_wait),
            adjusted_pp_per_10pct=coef, adjusted_ci_low=coef - 1.96 * se,
            adjusted_ci_high=coef + 1.96 * se, adjusted_pp_2022_onward=recent_coef, **change,
        ))
    results = pd.DataFrame(summaries).sort_values("adjusted_pp_per_10pct")
    results.to_csv(HERE / "attendance-and-waits-by-hospital.csv", index=False, float_format="%.5f")
    print(results[["hospital", "months", "raw_r", "same_month_yoy_r", "adjusted_pp_per_10pct",
                   "adjusted_ci_low", "adjusted_ci_high", "adjusted_pp_2022_onward"]].to_string(index=False))
    print("Totals:", len(results), results.months.sum(), results.same_month_yoy_pairs.sum(),
          "positive", results.adjusted_pp_per_10pct.gt(0).sum(),
          "interval entirely positive", results.adjusted_ci_low.gt(0).sum(),
          "interval entirely negative", results.adjusted_ci_high.lt(0).sum())
    print("Medians:", results[["raw_r", "same_month_yoy_r", "adjusted_pp_per_10pct",
                               "adjusted_pp_2022_onward"]].median().to_dict())

    fig, ax = plt.subplots(figsize=(10.5, max(6, len(results) * .27)), layout="constrained")
    y = np.arange(len(results))
    ax.axvline(0, color="#8d999d", lw=1)
    ax.hlines(y, results.adjusted_ci_low, results.adjusted_ci_high, color="#83a6b4", lw=1.3)
    ax.scatter(results.adjusted_pp_per_10pct, y, color="#21667b", s=23, zorder=3)
    ax.set_yticks(y, results.hospital, fontsize=8)
    ax.set_xlabel("Change in share over four hours per 10% higher daily attendance (percentage points)")
    ax.set_title("A&E attendance and long visits, estimated separately by hospital", loc="left", weight="bold")
    ax.spines[["top", "right", "left"]].set_visible(False)
    ax.tick_params(axis="y", length=0)
    fig.savefig(HERE / "attendance-and-waits-by-hospital.png", dpi=175)


if __name__ == "__main__":
    main()



