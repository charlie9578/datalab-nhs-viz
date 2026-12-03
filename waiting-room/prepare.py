import csv
import json
from pathlib import Path

root = Path(__file__).parent
source = root.parent / "data-viz-2026/data/A&E/Level_1_Activity.csv"
sites, months, unnamed = {}, set(), {}
with source.open(encoding="utf-8-sig", newline="") as stream:
    for row in csv.DictReader(stream):
        if row["AttendanceCategory"] != "All":
            continue
        month = row["Month"]
        months.add(month)
        name, board, kind = (row[k] for k in ("HospitalName", "HBName", "DepartmentType"))
        if not name:
            unnamed[month] = unnamed.get(month, 0) + int(row["NumberOfAttendancesAll"])
            continue
        key = (name, board, kind)
        site = sites.setdefault(key, dict(name=name, board=board, kind=kind, postcode="", data={}))
        site["postcode"] = row["Postcode"] or site["postcode"]
        fields = ("NumberOfAttendancesAll", "NumberOver4HoursAll", "NumberOfAttendancesEpisode",
                  "NumberOver4HoursEpisode", "NumberOver8HoursEpisode", "NumberOver12HoursEpisode")
        values = [int(float(row[field])) if row[field] else None for field in fields]
        if not 0 <= values[1] <= values[0]:
            values[1] = None
        previous = site["data"].get(month)
        if previous:
            values = [a + b if a is not None and b is not None else None
                      for a, b in zip(previous, values)]
        site["data"][month] = values

locations_file = root / "locations.json"
locations = json.loads(locations_file.read_text()) if locations_file.exists() else {}
for site in sites.values():
    site["point"] = locations.get(site["postcode"].replace(" ", "").upper())

boundary = root / "scotland.json"
polygons = []
if boundary.exists():
    geo = json.loads(boundary.read_text(encoding="utf-8-sig"))
    for feature in geo["features"]:
        geometry = feature["geometry"]
        parts = geometry["coordinates"]
        if geometry["type"] == "Polygon":
            parts = [parts]
        for part in parts:
            ring = part[0]
            simplified = [ring[0]]
            for point in ring[1:]:
                x, y = simplified[-1]
                if (point[0] - x)**2 + (point[1] - y)**2 > .004**2:
                    simplified.append(point)
            if len(simplified) >= 4:
                polygons.append([[round(x, 4), round(y, 4)] for x, y, *_ in simplified])
demographics = {}
with source.with_name("Level_2_Demographics.csv").open(encoding="utf-8-sig", newline="") as stream:
    for row in csv.DictReader(stream):
        board, kind, month = (row[field] for field in ("HBName", "DepartmentType", "Month"))
        age, sex = row["Age"], row["Sex"]
        if not age or not sex:
            continue
        profiles = demographics.setdefault(board, {}).setdefault(kind, {}).setdefault(month, {})
        profile = (age, sex)
        profiles[profile] = profiles.get(profile, 0) + int(row["NumberOfAttendances"])
for departments in demographics.values():
    for month_profiles in departments.values():
        for month, profiles in month_profiles.items():
            month_profiles[month] = [[age, sex, count] for (age, sex), count in sorted(profiles.items())]

payload = dict(months=sorted(months), sites=sorted(sites.values(), key=lambda site: site["name"]),
               unnamed=unnamed, polygons=polygons, demographics=demographics)
(root / "dist/data.js").write_text("window.aeData = " + json.dumps(payload, separators=(",", ":")) + ";\n", encoding="utf-8")
print(len(sites), len(months), len(polygons), sum(bool(site["point"]) for site in sites.values()))






