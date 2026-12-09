"""Exploratory hospital-level screening. No publication or deployment."""
import csv,io,json,hashlib,re,math
from collections import defaultdict,Counter
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request,urlopen
from openpyxl import load_workbook
BASE="https://www.opendata.nhs.scot"
IDS={"activity":"37ba17b1-c323-492c-87d5-e986aae9ab59","referral":"235407ca-1676-472e-9e4d-6e7230934a95","discharge":"c4622324-f59c-4011-a67b-83b59c59ca94","beds":"f272bb7d-5320-4491-84c1-614a2c064007","sites":"1a4e3f48-3d9b-4769-80e9-3ef6d27852fe","hospitals":"c698f450-eeed-41a0-88f7-c1e40a568acc"}
COST="https://publichealthscotland.scot/media/31617/d044-23_24.xlsx"
STAYS="https://publichealthscotland.scot/media/41529/inpatient-and-daycase-stays-by-nhs-board-of-treatment-to-march-2026.csv"
sources={}
def get(url):
    for i in range(3):
        try:
            with urlopen(Request(url,headers={"User-Agent":"WaitingRoomResearch/1.0"}),timeout=50) as r:return r.read()
        except Exception:
            if i==2:raise
def load(k):
    url=json.loads(get(BASE+"/api/3/action/resource_show?id="+IDS[k]))["result"]["url"] if k in IDS else {"cost":COST,"stays":STAYS}[k]
    raw=get(url); sources[k]={"url":url,"sha256":hashlib.sha256(raw).hexdigest()}
    if k=="cost":return list(load_workbook(io.BytesIO(raw),read_only=True,data_only=True)["R044"].values)
    return list(csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))))
def num(x):
    try:
        x=float(x)
        return x if math.isfinite(x) else None
    except (TypeError,ValueError):return None
def norm(x):return re.sub(r"[^a-z0-9]","",str(x).lower().replace("&","and"))
def code(x):return bool(re.fullmatch(r"[A-Z]\d{3}[A-Z]",str(x)))
def pearson(x,y):
    mx=sum(x)/len(x);my=sum(y)/len(y)
    den=math.sqrt(sum((v-mx)**2 for v in x)*sum((v-my)**2 for v in y))
    return sum((a-mx)*(b-my) for a,b in zip(x,y))/den if den else None
def ranks(x):
    order=sorted(range(len(x)),key=lambda i:x[i]);out=[0]*len(x);i=0
    while i<len(x):
        j=i+1
        while j<len(x) and x[order[j]]==x[order[i]]:j+=1
        for k in order[i:j]:out[k]=(i+j+1)/2
        i=j
    return out
def main():
    with ThreadPoolExecutor(max_workers=6) as ex:
        futures={k:ex.submit(load,k) for k in [*IDS,"cost","stays"]}
        raw={}
        for k,f in futures.items():
            try:raw[k]=f.result();print("LOADED",k,len(raw[k]),flush=True)
            except Exception as e:
                print("SOURCE_ERROR",k,repr(e),flush=True)
                if k=="activity":raise
                raw[k]=[]
    lookup={r["HospitalCode"]:(r["HospitalName"],r.get("Postcode","")) for r in raw["hospitals"]}
    lookup.update({r["TreatmentLocationCode"]:(r["TreatmentLocationName"],r.get("TreatmentLocationPostcode","")) for r in raw["sites"] if r.get("TreatmentLocationName")})
    hosp_by_identity=defaultdict(set)
    for r in raw["hospitals"]:hosp_by_identity[(norm(r["HospitalName"]),norm(r.get("Postcode")))].add(r["HospitalCode"])
    acts={}
    for r in raw["activity"]:
        k=r["TreatmentLocation"];m=r["Month"]
        if not code(k) or r["DepartmentType"]!="Type 1" or r["AttendanceCategory"]!="All" or m<"202501":continue
        vals=[num(r[f]) for f in ["NumberOfAttendancesEpisode","NumberOver4HoursEpisode","NumberOver8HoursEpisode","NumberOver12HoursEpisode"]]
        if any(v is None for v in vals) or not vals[0]>0 or not vals[0]>=vals[1]>=vals[2]>=vals[3]>=0:continue
        if (k,m) in acts:raise ValueError("duplicate activity "+str((k,m)))
        acts[k,m]=vals
    months=sorted({m for k,m in acts});latest=months[-1];recent=months[-3:];year=months[-12:]
    def aggregate(k,ms):
        if not all((k,m) in acts for m in ms):return None
        a=[sum(acts[k,m][i] for m in ms) for i in range(4)]
        return [a[0],*[100*v/a[0] for v in a[1:]]]
    keys=sorted(k for k,m in acts if m==latest)
    profile={}
    for source,field in [("referral","Referral"),("discharge","Discharge")]:
        d=defaultdict(lambda:defaultdict(Counter));latest_profile=max((r["Month"] for r in raw[source] if code(r["TreatmentLocation"]) and r["DepartmentType"]=="Type 1"),default="")
        for r in raw[source]:
            if r["Month"]!=latest_profile or r["DepartmentType"]!="Type 1" or not code(r["TreatmentLocation"]):continue
            if r["Age"].lower() in ("all","total","all ages") or r[field].lower() in ("all","total"):continue
            n=num(r["NumberOfAttendances"])
            if n is None or n<0:continue
            d[r["TreatmentLocation"]]["age"][r["Age"]]+=n
            d[r["TreatmentLocation"]][field][r[field]]+=n
        profile[source]=(latest_profile,d)
    bedrows={}
    q=max((r["Quarter"] for r in raw["beds"] if r["SpecialtyName"]=="All Acute"),default="")
    for r in raw["beds"]:
        if r["Quarter"]!=q or r["SpecialtyName"]!="All Acute" or not code(r["Location"]):continue
        a,b=num(r["AllStaffedBeddays"]),num(r["TotalOccupiedBeddays"])
        s,o=num(r["AverageAvailableStaffedBeds"]),num(r["AverageOccupiedBeds"])
        if a is None or b is None or s is None or o is None or a<=0 or b<0:continue
        if r["Location"] in bedrows:raise ValueError("duplicate beds")
        bedrows[r["Location"]]=(100*b/a,s,s-o)
    costs={}
    for i,r in enumerate(raw["cost"],1):
        if len(r)<28 or re.sub(r"^\d+","",str(r[0])).strip() not in ("A&E","Accident & Emergency") or not code(r[2]):continue
        n,med,nurse,unit=map(num,[r[6],r[9],r[10],r[27]])
        if r[2] in costs:raise ValueError("duplicate cost")
        costs[r[2]]={"row":i,"cost":unit if unit and unit>0 else None,"medical":med,"nursing":nurse,"cost_attendances":n}
    stayrows=defaultdict(list)
    for r in raw["stays"]:
        if r["measure"]=="Emergency Inpatients" and code(r["loc_code"]) and r["quarter_date"][-4:] in ("2025","2026") and (r["quarter_date"][-4:]=="2025" and not r["quarter_date"].startswith("31/03") or r["quarter_date"]=="31/03/2026"):
            stayrows[r["loc_code"]].append(r)
    rows=[]
    for k in keys:
        name,post=lookup.get(k,(k,""))
        hcodes=hosp_by_identity.get((norm(name),norm(post)),set())
        # Direct exact hospital code, or unique name+postcode linkage.
        hc=k if k in bedrows or k in costs or k in stayrows else next(iter(hcodes)) if len(hcodes)==1 else k
        a=aggregate(k,[latest]);b=aggregate(k,recent);y=aggregate(k,year)
        row={"code":k,"hospital_code":hc,"name":name,"child":"children" in name.lower(),"month":a,"three_month":b,"twelve_month":y,"factors":{"volume":a[0],"volume_12m":y[0] if y else None},"quality":{}}
        f=row["factors"]
        for source,(m,dd) in profile.items():
            c=dd.get(k)
            if not c:continue
            ages=c["age"];n=sum(ages.values());ref=c["Referral" if source=="referral" else "Discharge"];den=sum(ref.values())
            expected=acts.get((k,m),[None])[0]
            row["quality"][source]={"date":m,"count":n,"episode_total":expected,"matches":n==expected,"age_categories":dict(ages)}
            if not n or n!=expected or den!=n:continue
            if source=="referral":
                f.update(age75=100*ages.get("75 plus",0)/n,under18=100*ages.get("Under 18",0)/n,ambulance=100*ref.get("Ambulance",0)/n,nhs24=100*ref.get("NHS 24",0)/n,self_referral=100*ref.get("Self Referral",0)/n,unknown_referral=100*sum(v for key,v in ref.items() if key.lower() in ("unknown","not known","",":"))/n)
            else:f.update(admitted=100*ref.get("Admission to same Hospital",0)/n,home=100*ref.get("Discharged Home or to usual Place of Residence",0)/n)
        if hc in bedrows:
            occupancy,staff,free=bedrows[hc];f.update(occupancy=occupancy,staffed_beds=staff,free_beds=free)
            if y:f["free_per_100_daily_visits"]=free/(y[0]/365)*100
        if hc in costs:
            co=costs[hc];row["cost_source"]=co;f["cost_per_visit"]=co["cost"]
            n=co["cost_attendances"]
            if n and n>0:
                for key in ("medical","nursing"):
                    w=co[key]
                    if w and w>0:f["visits_per_"+key+"_wte"]=n/w
        sr=stayrows.get(hc,[])
        if len(sr)==4 and len({r["quarter_date"] for r in sr})==4:
            ns=[num(r["stays"]) for r in sr];ds=[num(r["los"]) for r in sr]
            if all(v is not None and v>=0 for v in ns+ds) and sum(ns)>0:
                f.update(emergency_stays=sum(ns),mean_inpatient_los=sum(ds)/sum(ns))
                if "free_beds" in f:f["free_per_100_daily_emergency_stays"]=f["free_beds"]/(sum(ns)/365)*100
        rows.append(row)
    stats=[]
    for factor in sorted({k for row in rows for k in row["factors"]}):
        for group in ("all","non_specialist_children"):
            for outcome,idx in [("month4",1),("three_month4",1),("twelve_month4",1),("twelve_month12",3)]:
                field=outcome.rstrip("0123456789")
                r=[(v["factors"].get(factor),v[field][idx],v["name"]) for v in rows if (group=="all" or not v["child"]) and v.get(field) and v["factors"].get(factor) is not None]
                if len(r)<5:continue
                x,y,_=zip(*r)
                stats.append({"factor":factor,"group":group,"outcome":outcome,"n":len(r),"r":pearson(x,y),"rho":pearson(ranks(x),ranks(y))})
    result={"sources":sources,"latest":latest,"recent":recent,"year":year,"bed_quarter":q,"profile_months":{k:v[0] for k,v in profile.items()},"cost_year":"2023/24","stays_year":"2025/26","rows":rows,"stats":stats}
    with open("hospital-snapshot.json","w") as f:json.dump(result,f,indent=2)
    print("SNAPSHOT_JSON="+json.dumps(result,separators=(",",":")),flush=True)
if __name__=="__main__":main()
