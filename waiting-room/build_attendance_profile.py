"""Build annual Scotland Type 1 attendance profiles, 2018–2025.
Run from any directory. Uses official PHS CSVs (or explicit local inputs).
Writes only the specified output file; never deploys or pushes.
"""
import argparse
import csv
import hashlib
import io
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from publish_national import BASE, download

IDS = {
    "activity": "37ba17b1-c323-492c-87d5-e986aae9ab59",
    "demographics": "6abbf8e4-e4e0-4a56-a7b9-f7c7b4171ff3",
    "referral": "235407ca-1676-472e-9e4d-6e7230934a95",
    "destination": "c4622324-f59c-4011-a67b-83b59c59ca94",
}
YEARS = range(2018, 2026)
BOARD = re.compile(r"S080000\d{2}$")
SITE = re.compile(r"[A-Z]\d{3}[A-Z]$")
UNKNOWN = {"",":","not known","unknown","not recorded","not specified","missing","not available"}
TOTAL = {"all","total","all ages","all persons","all sexes","both sexes","all deprivation quintiles","all referrals","all discharges","all categories"}


def load(name, local=None):
    if local:
        url = str(local)
        raw = Path(local).read_bytes()
    else:
        meta = json.loads(download(BASE + "/api/3/action/resource_show?id=" + IDS[name]))
        url = meta["result"]["url"]
        raw = download(url)
    reader = csv.DictReader(io.StringIO(raw.decode("utf-8-sig")))
    return reader, {"resource": IDS[name], "url": url, "sha256": hashlib.sha256(raw).hexdigest()}


def category(v):
    v = (v or "").strip()
    return "Unknown" if v.lower() in UNKNOWN else v


def count(v):
    try:
        f = float(v)
        if f >= 0 and f.is_integer():
            return int(f)
    except (TypeError, ValueError, OverflowError):
        pass
    return None


def build(paths):
    metrics = {m: defaultdict(Counter) for m in ("age","sex","deprivation","referral","destination")}
    activity = defaultdict(Counter)
    provenance = {}
    coverage = {}
    # National sums from non-overlapping territorial board rows, not Scotland totals.
    # Referral/destination and activity are further restricted to individual sites.
    # Profile resources cover new and unplanned return attendances as described by PHS.
    fields = {"demographics":{"age":"Age","sex":"Sex","deprivation":"Deprivation"},
              "referral":{"referral":"Referral"},"destination":{"destination":"Discharge"}}
    for name in IDS:
        reader, provenance[name] = load(name, paths.get(name))
        required = {"Month","HBT","DepartmentType","Country"}
        if name != "demographics": required.add("TreatmentLocation")
        if name == "activity":
            required |= {"AttendanceCategory","NumberOfAttendancesAll","NumberOfAttendancesEpisode","NumberOver4HoursAll"}
        else:
            required |= {"NumberOfAttendances","Age",*fields[name].values()}
        if not required.issubset(reader.fieldnames):
            raise ValueError(f"{name}: missing fields {required-set(reader.fieldnames)}")
        seen = set()
        missing = Counter()
        months = defaultdict(set)
        groups = defaultdict(set)
        counts = Counter()
        for row in reader:
            month = str(row["Month"]).strip()
            if not re.fullmatch(r"\d{6}",month): continue
            year = int(month[:4])
            if year not in YEARS or row["DepartmentType"]!="Type 1" or row["Country"]!="S92000003" or not BOARD.fullmatch(row["HBT"]):
                continue
            if name != "demographics" and not SITE.fullmatch(row["TreatmentLocation"]):
                continue
            if "AttendanceCategory" in row and row["AttendanceCategory"] not in ("All","",None):
                continue
            if name=="activity" and row["AttendanceCategory"]!="All": continue
            # Reject aggregate category rows if present, rather than count them twice.
            dimensions = [] if name=="activity" else list(dict.fromkeys(["Age",*fields[name].values()]))
            if any((row[c] or "").strip().lower() in TOTAL for c in dimensions):
                continue
            key = (month,row["HBT"],row.get("TreatmentLocation"),*(row[c] for c in dimensions))
            if key in seen: raise ValueError(f"{name}: duplicate disjoint key {key}")
            seen.add(key)
            months[year].add(month)
            groups[year].add(row.get("TreatmentLocation") or row["HBT"])
            if name=="activity":
                n,e,w = (count(row[c]) for c in ("NumberOfAttendancesAll","NumberOfAttendancesEpisode","NumberOver4HoursAll"))
                if n is None or w is None or w>n:
                    missing[year]+=1
                    continue
                activity[year].update({"total":n,"over4":w,"episodes":e or 0})
                counts[year]+=n
            else:
                n=count(row["NumberOfAttendances"])
                if n is None:
                    missing[year]+=1
                    continue
                counts[year]+=n
                for metric,field in fields[name].items():
                    v=category(row[field])
                    if metric=="deprivation" and v not in {"1","2","3","4","5","Unknown"}:
                        raise ValueError(f"Unexpected deprivation category {v}")
                    metrics[metric][year][v]+=n
        if any(len(months[y])!=12 or counts[y]<=0 for y in YEARS):
            raise ValueError(f"{name}: incomplete year coverage")
        coverage[name]={str(y):{"months":len(months[y]),"groups":len(groups[y]),"count":counts[y],"missing_count_rows":missing[y]} for y in YEARS}
    for metric,annual in metrics.items():
        source = "demographics" if metric in ("age","sex","deprivation") else metric
        for y in YEARS:
            if sum(annual[y].values())!=coverage[source][str(y)]["count"]:
                raise ValueError(f"{metric} denominator mismatch")
    result={"years":list(YEARS),"scope":"Scotland Type 1; territorial board / individual site rows","activity":dict(activity),"metrics":{m:dict(v) for m,v in metrics.items()},"coverage":coverage,"sources":provenance}
    return result


def main():
    p=argparse.ArgumentParser(description=__doc__)
    for name in IDS: p.add_argument("--"+name)
    p.add_argument("--out",default=str(Path(__file__).parent/"dist/attendance-profile.js"))
    a=p.parse_args()
    result=build(vars(a))
    output=json.dumps(result,separators=(",",":"),ensure_ascii=False)
    Path(a.out).write_text("window.aeAttendanceProfile = "+output+";\n",encoding="utf-8")
    print("PROFILE_JSON="+output)

if __name__=="__main__": main()
