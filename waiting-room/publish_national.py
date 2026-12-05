"""Build the public national explorer from PHS open data (no private files).
Run from anywhere with Python 3. The publication ends in June 2026.
"""
import csv
import io
import json
import time
from http.client import HTTPException
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import URLError

ROOT = Path(__file__).resolve().parent
BASE = "https://www.opendata.nhs.scot"
RESOURCES = {
    "activity": "37ba17b1-c323-492c-87d5-e986aae9ab59",
    "demographics": "6abbf8e4-e4e0-4a56-a7b9-f7c7b4171ff3",
    "sites": "1a4e3f48-3d9b-4769-80e9-3ef6d27852fe",
    "hospitals": "c698f450-eeed-41a0-88f7-c1e40a568acc",
}
BOARDS = {
    "S08000015": "Ayrshire and Arran", "S08000016": "Borders",
    "S08000017": "Dumfries and Galloway", "S08000018": "Fife",
    "S08000019": "Forth Valley", "S08000020": "Grampian",
    "S08000021": "Greater Glasgow and Clyde",
    "S08000022": "Highland", "S08000023": "Lanarkshire",
    "S08000024": "Lothian", "S08000025": "Orkney",
    "S08000026": "Shetland", "S08000027": "Tayside", "S08000028": "Western Isles",
    "S08000029": "Fife", "S08000030": "Tayside",
    "S08000031": "Greater Glasgow and Clyde", "S08000032": "Lanarkshire",
}
# Preserve unknown geography codes rather than assigning an assumed name.
START, END = "200707", "202606"
FIELDS = ("NumberOfAttendancesAll", "NumberOver4HoursAll",
          "NumberOfAttendancesEpisode", "NumberOver4HoursEpisode",
          "NumberOver8HoursEpisode", "NumberOver12HoursEpisode")

def download(url):
    for attempt in range(4):
        try:
            with urlopen(Request(url, headers={"User-Agent": "TheWaitingRoom/1.0"}), timeout=90) as response:
                return response.read()
        except (OSError, HTTPException, URLError) as exc:
            if attempt == 3:
                raise
            print("Download retry", attempt + 1, str(exc), flush=True)
            time.sleep(2 ** attempt)

def resource(name):
    meta = json.loads(download(BASE + "/api/3/action/resource_show?id=" + RESOURCES[name]))
    if not meta.get("success"):
        raise ValueError("PHS resource unavailable: " + name)
    url = meta["result"]["url"]
    print(name, url, flush=True)
    try:
        return list(csv.DictReader(io.StringIO(download(url).decode("utf-8-sig"))))
    except (OSError, HTTPException, URLError):
        if name not in ("sites", "hospitals"):
            raise
        # The small reference tables can also be retrieved through CKAN.
        result = json.loads(download(BASE + "/api/3/action/datastore_search?resource_id=" +
                                     RESOURCES[name] + "&limit=5000"))["result"]
        if len(result["records"]) != result["total"]:
            raise ValueError("Incomplete reference table: " + name)
        return result["records"]

def number(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        try:
            return int(float(value))
        except (TypeError, ValueError, OverflowError):
            return None

def board_name(code):
    return BOARDS.get(code, code)

def build(activity, demographic_rows, site_rows, hospital_rows, locations, geo):
    lookup = {r["HospitalCode"]: (r["HospitalName"], r.get("Postcode", "")) for r in hospital_rows}
    lookup.update({r["TreatmentLocationCode"]: (r["TreatmentLocationName"], r.get("TreatmentLocationPostcode", ""))
                   for r in site_rows if r.get("TreatmentLocationName")})
    sites, months, unnamed = {}, set(), {}
    for row in activity:
        month = str(row["Month"])
        if not START <= month <= END or row["AttendanceCategory"] != "All":
            continue
        months.add(month)
        code, board, kind = (row[k] for k in ("TreatmentLocation", "HBT", "DepartmentType"))
        name, postcode = lookup.get(code, ("", ""))
        values = [number(row.get(field)) for field in FIELDS]
        if values[0] is None:
            continue
        if values[1] is None or not 0 <= values[1] <= values[0]:
            values[1] = None
        if not name:
            unnamed[month] = unnamed.get(month, 0) + values[0]
            continue
        key = (code, board, kind)
        site = sites.setdefault(key, {"name": name, "board": board_name(board), "kind": kind,
                         "postcode": postcode, "point": locations.get(str(postcode or "").replace(" ", "").upper()), "data": {}})
        previous = site["data"].get(month)
        site["data"][month] = values if previous is None else [
            a+b if a is not None and b is not None else None for a,b in zip(previous,values)]
    demographics = {}
    for row in demographic_rows:
        month = str(row["Month"])
        if not START <= month <= END or (row.get("AttendanceCategory") not in (None, "", "All")):
            continue
        age, sex, count = row.get("Age"), row.get("Sex"), number(row.get("NumberOfAttendances"))
        if not age or not sex or count is None or count < 0:
            continue
        profiles = demographics.setdefault(board_name(row["HBT"]), {}).setdefault(row["DepartmentType"], {}).setdefault(month, {})
        profiles[(age,sex)] = profiles.get((age,sex),0) + count
    for departments in demographics.values():
        for month_profiles in departments.values():
            for month, profiles in month_profiles.items():
                month_profiles[month] = [[age,sex,count] for (age,sex),count in sorted(profiles.items())]
    polygons = []
    for feature in geo.get("features", []):
        geometry = feature["geometry"]
        parts = geometry["coordinates"]
        if geometry["type"] == "Polygon":
            parts = [parts]
        for part in parts:
            ring = part[0]
            simplified = [ring[0]]
            for point in ring[1:]:
                x,y = simplified[-1][:2]
                if (point[0]-x)**2 + (point[1]-y)**2 > .004**2:
                    simplified.append(point)
            if len(simplified) >= 4:
                polygons.append([[round(x,4),round(y,4)] for x,y,*_ in simplified])
    result = {"months": sorted(months), "sites": sorted(sites.values(),key=lambda s:s["name"]),
              "unnamed": unnamed, "polygons": polygons, "demographics": demographics}
    if len(months) < 200 or END not in months or len(sites) < 30:
        raise ValueError("Incomplete national dataset; refusing to publish")
    if not any(site["point"] for site in sites.values()) or not polygons:
        raise ValueError("Missing map data; refusing to publish")
    return result

if __name__ == "__main__":
    # Use the original challenge extracts when they are available locally.
    original = ROOT.parent / "data-viz-2026/data/A&E"
    if (original / "Level_1_Activity.csv").exists() and (original / "Level_2_Demographics.csv").exists() and (ROOT / "scotland.json").exists():
        import runpy
        runpy.run_path(str(ROOT / "prepare.py"), run_name="__main__")
    else:
        data = {name: resource(name) for name in RESOURCES}
        locations = json.loads((ROOT / "locations.json").read_text())
        geo = json.loads(download("https://raw.githubusercontent.com/martinjc/UK-GeoJSON/master/json/administrative/sco/lad.json"))
        payload = build(data["activity"],data["demographics"],data["sites"],data["hospitals"],locations,geo)
        dest = ROOT / "dist/data.js"
        dest.write_text("window.aeData = " + json.dumps(payload,separators=(",",":")) + ";\n", encoding="utf-8")
        print(len(payload["months"]), "months;",len(payload["sites"]), "sites")
