"""Quarterly acute occupancy and episode duration comparison, review only."""
import csv,io,json,hashlib,re,math,statistics
from urllib.request import Request,urlopen
from pathlib import Path
BASE="https://www.opendata.nhs.scot"
IDS={"beds":"f272bb7d-5320-4491-84c1-614a2c064007","hospitals":"c698f450-eeed-41a0-88f7-c1e40a568acc","sites":"1a4e3f48-3d9b-4769-80e9-3ef6d27852fe"}
sources={}
def get(url):
    with urlopen(Request(url,headers={"User-Agent":"WaitingRoomResearch/1.0"}),timeout=60) as r:return r.read()
def load(k):
    url=json.loads(get(BASE+"/api/3/action/resource_show?id="+IDS[k]))["result"]["url"]
    raw=get(url);sources[k]={"url":url,"sha256":hashlib.sha256(raw).hexdigest()}
    return list(csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))))
def norm(x):return re.sub(r"[^a-z0-9]","",str(x).lower().replace("&","and"))
def corr(a,b):
    ma,mb=statistics.mean(a),statistics.mean(b)
    den=math.sqrt(sum((v-ma)**2 for v in a)*sum((v-mb)**2 for v in b))
    return sum((x-ma)*(y-mb) for x,y in zip(a,b))/den if den else None
def main():
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(max_workers=3) as ex:raw=dict(zip(IDS,ex.map(load,IDS)))
    codes={}
    for r in raw["hospitals"]+raw["sites"]:
        if "HospitalCode" in r:k=(norm(r["HospitalName"]),norm(r["Postcode"]));code=r["HospitalCode"]
        else:k=(norm(r["TreatmentLocationName"]),norm(r["TreatmentLocationPostcode"]));code=r["TreatmentLocationCode"]
        codes.setdefault(k,set()).add(code)
    b={};duplicates=set()
    for r in raw["beds"]:
        if r["SpecialtyName"]!="All Acute" or not "2021Q2"<=r["Quarter"]<="2026Q2":continue
        key=r["Location"],r["Quarter"]
        if key in b:duplicates.add(key);continue
        try:
            a,o=float(r["AllStaffedBeddays"]),float(r["TotalOccupiedBeddays"])
            if a>0 and o>=0:b[key]=(100*o/a,float(r["AverageAvailableStaffedBeds"]),r["QuarterQF"])
        except ValueError:pass
    js=Path("waiting-room/dist/data.js").read_text()
    data=json.loads(js.strip().removeprefix("window.aeData = ").removesuffix(";"))
    quarters=[f"{y}Q{q}" for y in range(2021,2027) for q in range(1,5) if "2021Q2"<=f"{y}Q{q}"<="2026Q2"]
    rows=[];excluded=[]
    for s in data["sites"]:
        if s["kind"]!="Type 1":continue
        if not all(m in s["data"] for m in ["202104","202606"]):continue
        if "children" in s["name"].lower():excluded.append([s["name"],"specialist children"]);continue
        matches=codes.get((norm(s["name"]),norm(s["postcode"])),set())
        matches=[k for k in matches if all((k,q) in b and (k,q) not in duplicates for q in quarters)]
        if len(matches)!=1:excluded.append([s["name"],"no unique complete bed series",list(matches)]);continue
        code=matches[0];p=[]
        for q in quarters:
            yr,qn=q.split("Q");ms=[yr+f"{(int(qn)-1)*3+i:02}" for i in [1,2,3]]
            a=[s["data"].get(m) for m in ms]
            if any(r is None or not all(isinstance(v,int) for v in r[2:6]) or not r[2]>=r[3]>=r[4]>=r[5]>=0 or r[2]<=0 for r in a):break
            n=sum(r[2] for r in a);n4=sum(r[3] for r in a)
            occ,staff,qual=b[code,q]
            p.append([q,occ,n,n4,100*n4/n,staff,qual])
        if len(p)!=len(quarters):excluded.append([s["name"],"missing activity"]);continue
        def cr(p):return corr([r[1] for r in p],[r[4] for r in p])
        diff=[(p[i][1]-p[i-1][1],p[i][4]-p[i-1][4]) for i in range(1,len(p))]
        rows.append({"name":s["name"],"code":code,"board":s["board"],"quarters":p,"r":cr(p),"r2023":cr([r for r in p if r[0]>="2023Q1"]),"rDiff":corr(*zip(*diff)),"change":[p[-1][1]-p[0][1],p[-1][4]-p[0][4]]})
    if len(rows)!=27:raise ValueError("unexpected cohort "+str(len(rows))+" "+str(excluded))
    if len({r["code"] for r in rows})!=len(rows):raise ValueError("duplicates")
    # pooled within-hospital quarterly departures, and departures from hospital and common quarter means
    def demean(k,twoway):
        site_means=[statistics.mean([r[k] for r in s["quarters"]]) for s in rows]
        quarter_means=[statistics.mean([s["quarters"][j][k] for s in rows]) for j in range(len(quarters))]
        grand=statistics.mean(site_means)
        return [r[k]-site_means[i]-(quarter_means[j]-grand if twoway else 0) for i,s in enumerate(rows) for j,r in enumerate(s["quarters"])]
    result={"sources":sources,"quarters":quarters,"rows":rows,"excluded":excluded,"duplicateBedKeys":sorted(duplicates),"pooledWithin":corr(demean(1,False),demean(4,False)),"pooledTwoWay":corr(demean(1,True),demean(4,True))}
    print("QUARTERLY_JSON="+json.dumps(result,separators=(",",":")),flush=True)
if __name__=="__main__":main()
