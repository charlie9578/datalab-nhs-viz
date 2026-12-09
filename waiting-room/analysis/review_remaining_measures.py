"""Review source extraction only; no website writes."""
import csv,io,json,hashlib,re
from urllib.request import Request,urlopen
from openpyxl import load_workbook
def get(url):
    with urlopen(Request(url,headers={"User-Agent":"WaitingRoomResearch/1.0"}),timeout=45) as r:return r.read()
def emit(name,fn):
    try: print(name+"="+json.dumps(fn(),default=str),flush=True)
    except Exception as e:print(name+"_ERROR",repr(e),flush=True)
def staffing():
    urls={2019:"https://publichealthscotland.scot/media/19849/costs_d044_2020.xlsx",2022:"https://publichealthscotland.scot/media/33978/d044-22_23.xlsx",2023:"https://publichealthscotland.scot/media/31617/d044-23_24.xlsx"}
    out=[]
    for y,url in urls.items():
        raw=get(url);w=load_workbook(io.BytesIO(raw),read_only=True,data_only=True)
        rows=[]
        for i,r in enumerate(w["R044"].values,1):
            if re.sub(r"^\d+","",str(r[0])).strip() in {"A&E","Accident & Emergency"} and r[2] is None and str(r[3]).startswith("NHS "):
                rows.append(dict(row=i,board=r[1],name=r[3],n=r[6],medical=r[9],nursing=r[10],unit=r[27]))
        out.append(dict(year=y,url=url,sha256=hashlib.sha256(raw).hexdigest(),rows=rows))
    return out
def stays():
    url="https://publichealthscotland.scot/media/41529/inpatient-and-daycase-stays-by-nhs-board-of-treatment-to-march-2026.csv"
    raw=get(url);reader=csv.DictReader(io.StringIO(raw.decode("utf-8-sig")));rows=list(reader)
    print("STAYS_FIELDS",reader.fieldnames)
    print("STAYS_SAMPLE",json.dumps(rows[:3]))
    return dict(url=url,sha256=hashlib.sha256(raw).hexdigest(),rows=[r for r in rows if any(str(v).lower() in ("scot","s92000003","g107h") for v in r.values()) and any("emergency" in str(v).lower() for v in r.values())][:250])
def population():
    url="https://www.nrscotland.gov.uk/media/mk5n4ivw/mid-year-population-estimates-time-series-data.xlsx"
    url="https://www.nrscotland.gov.uk/media/kmepnkhq/mid-year-population-estimates-time-series-data.xlsx"
    raw=get(url);w=load_workbook(io.BytesIO(raw),read_only=True,data_only=True)
    return dict(url=url,sha256=hashlib.sha256(raw).hexdigest(),sheets=w.sheetnames,preview={s:[list(r[:25]) for r in w[s].iter_rows(max_row=14,values_only=True)] for s in w.sheetnames[:6]})
emit("STAFF",staffing)
emit("STAYS",stays)
emit("POP",population)
