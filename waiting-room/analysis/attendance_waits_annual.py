"""Estimate a separate attendance slope for every complete hospital-year."""
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.colors import TwoSlopeNorm

from attendance_waits import HERE, load_monthly


def fit_hospital(monthly):
    years = pd.get_dummies(monthly.year, dtype=float)
    season = pd.get_dummies(monthly.month.dt.month, drop_first=True, dtype=float)
    # Year slopes use changes around the same hospital-year's own typical volume.
    centered = monthly.log_daily_attendances - monthly.groupby("year").log_daily_attendances.transform("mean")
    slopes = years.mul(centered, axis=0)
    x = np.column_stack([years, season, slopes])
    y = monthly.over_4h_pct.to_numpy()
    beta, _, rank, _ = np.linalg.lstsq(x, y, rcond=None)
    if rank != x.shape[1]:
        raise ValueError(f"Cannot identify separate year slopes for {monthly.hospital.iloc[0]}")
    bread = np.linalg.pinv(x.T @ x)
    leverage = np.einsum("ij,jk,ik->i", x, bread, x)
    score = x * ((y - x @ beta) / (1 - leverage))[:, None]
    covariance = bread @ score.T @ score @ bread
    scale = np.log(1.1)
    intervals = 1.96 * np.sqrt(np.diag(covariance)[-len(years.columns):]) * scale

    annual = monthly.groupby("year").agg(
        annual_attendances=("attendances", "sum"), annual_over_4h=("over_4h", "sum"),
        months=("month", "size"), min_daily_attendances=("attendances_per_day", "min"),
        max_daily_attendances=("attendances_per_day", "max"),
    )
    annual["annual_over_4h_pct"] = 100 * annual.annual_over_4h / annual.annual_attendances
    annual["change_attendances_from_previous_year_pct"] = 100 * annual.annual_attendances.pct_change()
    annual["change_over_4h_from_previous_year_pp"] = annual.annual_over_4h_pct.diff()
    gaps = annual.index.to_series().diff().ne(1)
    annual.loc[gaps, ["change_attendances_from_previous_year_pct", "change_over_4h_from_previous_year_pp"]] = np.nan
    annual["within_year_pp_per_10pct"] = beta[-len(years.columns):] * scale
    annual["within_year_ci_low"] = annual.within_year_pp_per_10pct - intervals
    annual["within_year_ci_high"] = annual.within_year_pp_per_10pct + intervals
    annual["within_year_raw_r"] = [subset.attendances_per_day.corr(subset.over_4h_pct)
                                   for _, subset in monthly.groupby("year")]
    return annual.reset_index()


def draw(results):
    matrix = results.pivot(index="hospital", columns="year", values="within_year_pp_per_10pct")
    fig, ax = plt.subplots(figsize=(11.8, 10), layout="constrained")
    bound = max(1, np.nanpercentile(np.abs(matrix.to_numpy()), 95))
    color = ax.imshow(matrix.to_numpy(), aspect="auto", cmap="RdBu_r",
                      norm=TwoSlopeNorm(vcenter=0, vmin=-bound, vmax=bound))
    ax.set_xticks(np.arange(len(matrix.columns)), matrix.columns)
    ax.set_yticks(np.arange(len(matrix.index)), matrix.index, fontsize=8)
    ax.set_title("Busier months and A&E waits within each hospital-year", loc="left", weight="bold")
    ax.tick_params(length=0)
    colorbar = fig.colorbar(color, ax=ax, shrink=.78, pad=.025, extend="both")
    colorbar.set_label("Percentage-point change in over-four-hour share\nper 10% higher attendances per day")
    # Mark only cells whose descriptive interval excludes zero.
    flags = results.assign(clear=results.within_year_ci_low.gt(0) | results.within_year_ci_high.lt(0))
    flags = flags.pivot(index="hospital", columns="year", values="clear").reindex_like(matrix)
    for row, col in zip(*np.where(flags.eq(True).to_numpy())):
        ax.plot(col, row, ".", color="black", markersize=3)
    ax.set_xlabel("Calendar year · Dots mark approximate 95% intervals that exclude zero")
    fig.savefig(HERE / "attendance-and-waits-by-hospital-year.png", dpi=165)


def main():
    monthly = load_monthly()
    monthly["year"] = monthly.month.dt.year
    monthly = monthly[monthly.year.between(2015, 2025)]
    valid = monthly.groupby(["hospital", "HBName", "year"]).month.transform("nunique").eq(12)
    monthly = monthly.loc[valid].sort_values("month")
    results = pd.concat(
        [fit_hospital(group).assign(hospital=hospital, board=board)
         for (hospital, board), group in monthly.groupby(["hospital", "HBName"])],
        ignore_index=True
    )
    results = results[["hospital", "board", *[col for col in results if col not in ("hospital", "board")]]]
    results.to_csv(HERE / "attendance-and-waits-by-hospital-year.csv", index=False, float_format="%.6g")
    print("Hospital-years", len(results), "sites", results.hospital.nunique())
    for label, sample in [("all", results), ("excluding 2020–21", results[~results.year.isin([2020, 2021])])]:
        print(label, "n", len(sample), "positive", sample.within_year_pp_per_10pct.gt(0).sum(),
              "positive interval", sample.within_year_ci_low.gt(0).sum(),
              "negative interval", sample.within_year_ci_high.lt(0).sum(),
              "median", round(sample.within_year_pp_per_10pct.median(), 2))
    print(results.loc[results.hospital.str.contains("Crosshouse|Inverclyde") & results.year.ge(2022),
                      ["hospital", "year", "annual_attendances", "annual_over_4h_pct",
                       "within_year_pp_per_10pct", "within_year_ci_low", "within_year_ci_high"]].to_string(index=False))
    draw(results)


if __name__ == "__main__":
    main()
