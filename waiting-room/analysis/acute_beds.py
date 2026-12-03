"""Join Scottish Type 1 A&E and hospital acute-bed data and estimate associations."""
import argparse
from pathlib import Path
import re

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
ACTIVITY = HERE.parent.parent / "data-viz-2026/data/A&E/Level_1_Activity.csv"
ATTENDANCE = "NumberOfAttendancesAll"
OVER4 = "NumberOver4HoursAll"
EPISODES = "NumberOfAttendancesEpisode"
OVER12 = "NumberOver12HoursEpisode"


def normalize(value):
    return re.sub(r"[^a-z0-9]", "", str(value).lower().replace("&", "and"))


def build_panel(beds_path, hospitals_path):
    visits = pd.read_csv(ACTIVITY)
    visits = visits.loc[
        visits.DepartmentType.eq("Type 1") & visits.AttendanceCategory.eq("All")
        & visits.Month.between(202104, 202606) & visits.HospitalName.notna()
    ].copy()
    hospitals = pd.read_csv(hospitals_path)
    hospitals["name_key"] = hospitals.HospitalName.map(normalize)
    visits["name_key"] = visits.HospitalName.map(normalize)
    visits["postcode_key"] = visits.Postcode.map(normalize)
    links = visits[["name_key", "postcode_key"]].drop_duplicates().merge(
        hospitals.assign(postcode_key=hospitals.Postcode.map(normalize)),
        on=["name_key", "postcode_key"], how="left", validate="many_to_one"
    )
    unmatched = links.loc[links.HospitalCode.isna(), ["name_key", "postcode_key"]]
    if not unmatched.empty:
        raise ValueError(f"Hospital codes missing for {unmatched.to_dict('records')}")
    visits = visits.merge(links[["name_key", "postcode_key", "HospitalCode"]],
                          on=["name_key", "postcode_key"], validate="many_to_one")
    visits["Quarter"] = (visits.Month // 100).astype(str) + "Q" + (
        (visits.Month % 100 - 1) // 3 + 1).astype(str)
    visits.loc[~visits[OVER4].between(0, visits[ATTENDANCE]), OVER4] = np.nan
    grouped = visits.groupby(["HospitalCode", "HospitalName", "HBName", "Quarter"])
    valid_quarters = grouped.Month.nunique().eq(3)
    counts = grouped[[ATTENDANCE, OVER4, EPISODES, OVER12]].sum(min_count=3)
    counts = counts.loc[valid_quarters].reset_index()
    counts = counts.dropna(subset=[ATTENDANCE, OVER4])
    assert not counts.duplicated(["HospitalCode", "Quarter"]).any()
    bed_data = pd.read_csv(beds_path)
    bed_data = bed_data[bed_data.SpecialtyName.eq("All Acute")].rename(columns={"Location": "HospitalCode"})
    bed_data = bed_data.loc[bed_data.HospitalCode.isin(counts.HospitalCode)]
    fields = ["HospitalCode", "Quarter", "AllStaffedBeddays", "TotalOccupiedBeddays",
              "AverageAvailableStaffedBeds", "AverageOccupiedBeds"]
    panel = counts.merge(bed_data[fields], on=["HospitalCode", "Quarter"],
                         validate="one_to_one", how="left", indicator=True)
    print("Unmatched hospital-quarters:", panel.loc[panel._merge.ne("both")]
          .groupby("HospitalName").size().to_dict())
    panel = panel.drop(columns="_merge").dropna(subset=fields[2:]).copy()
    panel = panel.loc[panel.AllStaffedBeddays.gt(0)].copy()
    panel["acute_occupancy_pct"] = 100 * panel.TotalOccupiedBeddays / panel.AllStaffedBeddays
    panel["unoccupied_staffed_acute_beds"] = panel.AverageAvailableStaffedBeds - panel.AverageOccupiedBeds
    panel["over_4h_pct"] = 100 * panel[OVER4] / panel[ATTENDANCE]
    panel["over_12h_pct"] = (100 * panel[OVER12] / panel[EPISODES]).where(
        panel[EPISODES].gt(0) & panel[OVER12].between(0, panel[EPISODES]))
    panel["log_attendances"] = np.log(panel[ATTENDANCE])
    panel["log_staffed_beds"] = np.log(panel.AverageAvailableStaffedBeds)
    return panel.sort_values(["HospitalCode", "Quarter"])


def design(frame, predictors, effects):
    pieces = [np.ones((len(frame), 1))]
    if predictors:
        pieces.append(frame[predictors].to_numpy(float))
    pieces.extend(pd.get_dummies(frame[column], drop_first=True, dtype=float).to_numpy()
                  for column in effects)
    return np.column_stack(pieces)


def estimate(frame, response, predictors, effects=(), weighted=False):
    frame = frame.dropna(subset=[response, *predictors])
    x = design(frame, predictors, effects)
    y = frame[response].to_numpy(float)
    weight = np.sqrt(frame[ATTENDANCE].to_numpy(float)) if weighted else np.ones(len(frame))
    xw, yw = x * weight[:, None], y * weight
    beta, _, rank, _ = np.linalg.lstsq(xw, yw, rcond=None)
    bread = np.linalg.pinv(xw.T @ xw)
    residual = yw - xw @ beta
    score = pd.DataFrame(xw * residual[:, None]).groupby(frame.HospitalCode.to_numpy()).sum().to_numpy()
    groups = len(score)
    adjusted_cov = (groups / (groups - 1)) * ((len(y) - 1) / (len(y) - rank)) * (
        bread @ score.T @ score @ bread)
    se = np.sqrt(np.diag(adjusted_cov))
    return beta[1:1 + len(predictors)], se[1:1 + len(predictors)], len(frame)


def residualize(frame, variable):
    x = design(frame, ["log_attendances"], ("HospitalCode", "Quarter"))
    y = frame[variable].to_numpy(float)
    return y - x @ np.linalg.lstsq(x, y, rcond=None)[0]


def plot(panel):
    fig, axes = plt.subplots(1, 2, figsize=(11, 4.8), layout="constrained")
    axes[0].scatter(panel.acute_occupancy_pct, panel.over_4h_pct, s=13, alpha=.4, color="#21667b")
    axes[0].set(xlabel="Acute bed occupancy (%)", ylabel="A&E visits over 4 hours (%)",
                title="All matched hospital-quarters")
    x = residualize(panel, "acute_occupancy_pct")
    y = residualize(panel, "over_4h_pct")
    axes[1].scatter(x, y, s=13, alpha=.4, color="#21667b")
    axes[1].axhline(0, color="#c5ced1", lw=.9)
    axes[1].axvline(0, color="#c5ced1", lw=.9)
    axes[1].set(xlabel="Adjusted acute occupancy (percentage points)",
                ylabel="Adjusted over-4-hour share (percentage points)",
                title="After adjusting for hospital, quarter and attendances")
    for ax, a, b in [(axes[0], panel.acute_occupancy_pct, panel.over_4h_pct), (axes[1], x, y)]:
        endpoints = np.array([min(a), max(a)])
        ax.plot(endpoints, np.polyval(np.polyfit(a, b, 1), endpoints), color="#ad4c32", lw=2)
        ax.spines[["top", "right"]].set_visible(False)
    fig.suptitle("Acute bed occupancy and A&E waits in Scotland", fontsize=15, weight="bold")
    fig.savefig(HERE / "acute-beds-and-ae-waits.png", dpi=170)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("beds_csv", type=Path)
    parser.add_argument("hospitals_csv", type=Path)
    args = parser.parse_args()
    panel = build_panel(args.beds_csv, args.hospitals_csv)
    panel.to_csv(HERE / "hospital-quarter.csv", index=False, float_format="%.8g")
    print("Coverage:", panel.HospitalCode.nunique(), len(panel), panel.Quarter.min(), panel.Quarter.max())
    print("Pearson correlations:\n", panel[["acute_occupancy_pct", "over_4h_pct", "over_12h_pct"]].corr())
    between = panel.groupby("HospitalCode")[["acute_occupancy_pct", "over_4h_pct", "over_12h_pct"]].mean()
    print("Across hospital averages:\n", between.corr())
    effects = ("HospitalCode", "Quarter")
    large = panel.loc[panel.groupby("HospitalCode").AverageAvailableStaffedBeds
                      .transform("median").ge(100)]
    panel["occupancy_above_95"] = (panel.acute_occupancy_pct - 95).clip(lower=0)
    panel["log_headroom"] = np.log1p(panel.unoccupied_staffed_acute_beds)
    for quarter in (panel.Quarter.min(), panel.Quarter.max()):
        subset = panel.loc[panel.Quarter.eq(quarter)]
        print(quarter, "staffed beds", round(subset.AverageAvailableStaffedBeds.sum(), 1),
              "unoccupied", round(subset.unoccupied_staffed_acute_beds.sum(), 1),
              "over 4 hours", round(100 * subset[OVER4].sum() / subset[ATTENDANCE].sum(), 2))
    for label, subset, predictors, controls, weighted in [
        ("Pooled", panel, ["acute_occupancy_pct"], (), False),
        ("Hospital and quarter", panel, ["acute_occupancy_pct"], effects, False),
        ("+ arrivals", panel, ["acute_occupancy_pct", "log_attendances"], effects, False),
        ("+ arrivals / weighted", panel, ["acute_occupancy_pct", "log_attendances"], effects, True),
        ("+ arrivals / median 100+ staffed beds", large,
         ["acute_occupancy_pct", "log_attendances"], effects, False),
        ("+ arrivals / nonlinear at 95%", panel,
         ["acute_occupancy_pct", "occupancy_above_95", "log_attendances"], effects, False),
        ("+ arrivals / unoccupied bed count", panel, ["log_headroom", "log_attendances"], effects, False),
        ("+ arrivals / staffed bed count", panel, ["log_staffed_beds", "log_attendances"], effects, False),
        ("+ arrivals / from 2022", panel.query("Quarter >= '2022Q1'"),
         ["acute_occupancy_pct", "log_attendances"], effects, False),
        ("+ arrivals and staffed beds", panel,
         ["acute_occupancy_pct", "log_attendances", "log_staffed_beds"], effects, False),
    ]:
        for outcome in ("over_4h_pct", "over_12h_pct"):
            beta, se, n = estimate(subset, outcome, predictors, controls, weighted)
            print(label, outcome, n, "coefficients", np.round(beta, 3), "cluster SE", np.round(se, 3))
    plot(panel)


if __name__ == "__main__":
    main()


