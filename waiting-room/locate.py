import csv, json, urllib.request
from pathlib import Path
root = Path(__file__).parent
with (root.parent / "data-viz-2026/data/A&E/Level_1_Activity.csv").open(encoding="utf-8-sig") as stream:
    codes = sorted({row["Postcode"].replace(" ", "").upper() for row in csv.DictReader(stream)} - {""})
locations = {}
for start in range(0, len(codes), 75):
    query = json.dumps({"postcodes": codes[start:start+75]}).encode()
    request = urllib.request.Request("https://api.postcodes.io/postcodes", query, {"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=20) as response:
        for item in json.load(response)["result"]:
            if item["result"]:
                locations[item["query"]] = [item["result"]["longitude"], item["result"]["latitude"]]
(root / "locations.json").write_text(json.dumps(locations, indent=2))
print(len(locations), len(codes))
