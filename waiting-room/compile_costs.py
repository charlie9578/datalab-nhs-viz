"""Compile verified annual A&E costs from downloaded public source files."""
import argparse
import csv
import re
from pathlib import Path

from openpyxl import load_workbook
from pypdf import PdfReader

ROOT = Path(__file__).parent
AUDIT = "https://audit.scot/docs/health/2010/nr_100812_emergency_departments.pdf#page=24"
BOOKS = {
    2019: "https://publichealthscotland.scot/media/19849/costs_d044_2020.xlsx",
    2022: "https://publichealthscotland.scot/media/33978/d044-22_23.xlsx",
    2023: "https://publichealthscotland.scot/media/31617/d044-23_24.xlsx",
}
GROUPS = {
    "Aberdeen Royal Infirmary and Royal Aberdeen Children's Hospital",
    "Ninewells Hospital and Perth Royal Infirmary",
    "Queen Margaret Hospital and Victoria Hospital",
}
FIELDS = ("financial_year_start", "hospital_code", "source_hospital", "site_name", "site_board",
          "scope", "attendances", "net_cost_gbp", "net_cost_per_attendance_gbp",
          "source_url", "source_location")


def audit_rows(path):
    page = PdfReader(path).pages[23].extract_text()
    page = page.replace("Aberdeen Royal Infirmary and Royal Aberdeen \nChildren's Hospital\n",
                        "Aberdeen Royal Infirmary and Royal Aberdeen Children's Hospital ")
    pattern = r"^(.+?)\s+(\d+\.\d{2}) (\d+\.\d{2}) (\d+\.\d{2}) -?\d+\.\d$"
    matches = [(name, rates) for name, *rates in re.findall(pattern, page, re.MULTILINE)
               if name != "Average"]
    if len(matches) != 27:
        raise ValueError(f"Expected 27 Audit Scotland rows, got {len(matches)}")
    for name, rates in matches:
        for year, rate in enumerate(rates, 2006):
            yield dict(financial_year_start=year, source_hospital=name,
                       scope="group" if name in GROUPS else "hospital",
                       net_cost_per_attendance_gbp=rate, source_url=AUDIT,
                       source_location="Exhibit 14")


def download_rows(path, sheet_name):
    if path.suffix == ".xls":
        import xlrd
        sheet = xlrd.open_workbook(str(path)).sheet_by_name(sheet_name)
        yield from (sheet.row_values(i) for i in range(sheet.nrows))
    else:
        workbook = load_workbook(path, read_only=True, data_only=True)
        try:
            yield from workbook[sheet_name].values
        finally:
            workbook.close()


def cost_rows(path, year, url, report=False):
    sheet_name = "Data" if report else "R044"
    for index, row in enumerate(download_rows(path, sheet_name), 1):
        specialty = re.sub(r"^\d+", "", str(row[0])).strip()
        if specialty not in {"A&E", "Accident & Emergency"}:
            continue
        if report:
            name, _, hospital_class, attendances = row[1:5]
            if not str(hospital_class).strip():
                continue
            code, net_thousands, rate = "", None, row[11]
        else:
            code, name = row[2:4]
            if not str(code or "").strip():
                continue
            attendances = row[6]
            net_thousands, rate = row[24:26] if year in (2010, 2011) else row[26:28]

        name = name.strip()
        scope = "group" if name in GROUPS or name in {"West Hospitals", "Highland Non-Hospital Clinics"} else "hospital"
        net = net_thousands * 1000 if isinstance(net_thousands, (int, float)) else None
        numeric_rate = isinstance(rate, (int, float))
        numeric_count = isinstance(attendances, (int, float))
        if not report and numeric_rate and (
            net is None or not numeric_count or attendances <= 0 or abs(net / attendances - rate) > .01
        ):
            raise ValueError(f"Cost per attendance does not reconcile in {year}, row {index}")
        yield dict(financial_year_start=year, hospital_code=str(code).strip(), source_hospital=name,
                   scope=scope, attendances=format(attendances, ".15g") if numeric_count else "",
                   net_cost_gbp=f"{net:.2f}" if net is not None else "",
                   net_cost_per_attendance_gbp=f"{rate:.2f}" if numeric_rate else "", source_url=url,
                   source_location=f"{sheet_name} row {index}")


def book_rows(directory):
    for year, url in BOOKS.items():
        name = f"nhs-d044-{year % 100:02d}{(year + 1) % 100:02d}.xlsx"
        yield from cost_rows(directory / name, year, url)

    for link in sorted(directory.glob("nhs-legacy-*.url")):
        end_year = int(link.stem.rsplit("-", 1)[1])
        paths = [path for path in directory.glob(link.stem + ".*")
                 if path.suffix in {".xls", ".xlsx", ".xlsm"}]
        if len(paths) != 1:
            raise ValueError(f"Expected one workbook next to {link}")
        yield from cost_rows(paths[0], end_year - 1, link.read_text().strip(),
                             report=end_year in (2010, 2015))

def normal(name):
    return re.sub(r"[^a-z0-9]", "", name.casefold().replace("&", "and"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_directory", type=Path)
    directory = parser.parse_args().source_directory
    with (directory / "nhs-hospitals.csv").open(encoding="utf-8-sig", newline="") as stream:
        hospitals = {row["HospitalCode"]: row["HospitalName"] for row in csv.DictReader(stream)}
    activity = ROOT.parent / "data-viz-2026/data/A&E/Level_1_Activity.csv"
    candidates = {}
    with activity.open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            name, month = row["HospitalName"], row["Month"]
            year = int(month[:4]) - (month[4:] < "04")
            if name and row["AttendanceCategory"] == "All":
                candidates.setdefault((year, normal(name)), set()).add((name, row["HBName"]))
    with (ROOT / "cost_site_aliases.csv").open(encoding="utf-8-sig", newline="") as stream:
        aliases = {row["source_hospital"]: row["site_name"] for row in csv.DictReader(stream)}
    records = list(audit_rows(directory / "nhs-audit-ae.pdf")) + list(book_rows(directory))
    for record in records:
        if record["scope"] != "hospital":
            continue
        source_name = record["source_hospital"]
        official_name = hospitals.get(record.get("hospital_code"), "")
        names = (source_name, official_name, aliases.get(source_name, ""))
        matches = set().union(*(candidates.get((record["financial_year_start"], normal(name)), set())
                                for name in names if name))
        victoria_boards = {"C113H": "NHS Highland", "F704H": "NHS Fife"}
        if record.get("hospital_code") in victoria_boards:
            board = victoria_boards[record["hospital_code"]]
            matches = {pair for pair in matches if pair[1] == board}
        if len(matches) == 1:
            record["site_name"], record["site_board"] = matches.pop()
    established_matches = {}
    for record in records:
        if record.get("site_name"):
            established_matches.setdefault(normal(record["source_hospital"]), set()).add(
                (record["site_name"], record["site_board"])
            )
    for record in records:
        if record["scope"] != "hospital" or record.get("site_name") or record.get("hospital_code"):
            continue
        historical = established_matches.get(normal(record["source_hospital"]), set())
        if len(historical) == 1:
            name, board = next(iter(historical))
            if (name, board) in candidates.get((record["financial_year_start"], normal(name)), set()):
                record["site_name"], record["site_board"] = name, board
    with (ROOT / "ae_costs.csv").open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(sorted(records, key=lambda row: (row["financial_year_start"], row["source_hospital"])))


if __name__ == "__main__":
    main()





