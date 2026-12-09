"""Read PHS acute bed data and preserve source rows for Act I."""
import csv,io,json,hashlib
from urllib.request import Request,urlopen
from collections import Counter
BASE="https://www.opendata.nhs.scot"
ID="f272bb7d-5320-4491-84c1-614a2c064007"
def get(url):
    with urlopen(Request(url,headers={"User-Agent":"WaitingRoomResearch/1.0"}),timeout=90) as r:
        return r.read()
meta=json.loads(get(BASE+"/api/3/action/resource_show?id="+ID))["result"]
raw=get(meta["url"])
reader=csv.DictReader(io.StringIO(raw.decode("utf-8-sig")))
print("FIELDS",reader.fieldnames)
rows=[r for r in reader if r["SpecialtyName"]=="All Acute"]
print("SCOPES",Counter((len(r["Location"]),r["Location"] if len(r["Location"])==9 else "") for r in rows))
print("BEDS_JSON="+json.dumps({"source":meta["url"],"sha256":hashlib.sha256(raw).hexdigest(),"rows":[r for r in rows if r["Location"] in ("S92000003","G107H") and "2018Q1"<=r["Quarter"]<="2026Q2"]}))
