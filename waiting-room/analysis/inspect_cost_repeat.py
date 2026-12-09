"""Inspect public cost and repeat-attendance sources for review."""
import csv, io, json, hashlib, re, sys
from pathlib import Path
from urllib.request import Request, urlopen
from openpyxl import load_workbook

def get(url):
    with urlopen(Request(url, headers={"User-Agent":"WaitingRoomResearch/1.0"}),timeout=40) as r:
        return r.read()

books={2019:"https://publichealthscotland.scot/media/19849/costs_d044_2020.xlsx",2022:"https://publichealthscotland.scot/media/33978/d044-22_23.xlsx",2023:"https://publichealthscotland.scot/media/31617/d044-23_24.xlsx"}
for year,url in books.items():
    try:
        raw=get(url); wb=load_workbook(io.BytesIO(raw),read_only=True,data_only=True)
        ws=wb["R044"]
        rows=[]
        for i,row in enumerate(ws.values,1):
            if re.sub(r"^\d+","",str(row[0])).strip() in {"A&E","Accident & Emergency"}:
                rows.append([i,*row[:30]])
            elif i<=12: print("HEADER",year,i,json.dumps(row[:30],default=str))
        print("COST_JSON="+json.dumps({"year":year,"url":url,"sha256":hashlib.sha256(raw).hexdigest(),"rows":rows},default=str))
    except Exception as e: print("COST_ERROR",year,repr(e))
resource="0ca3b959-b758-4532-bb55-aa86da28679e"
base="https://www.opendata.nhs.scot"
urls={}
try:
    urls["latest"]=json.loads(get(base+"/api/3/action/resource_show?id="+resource))["result"]["url"]
except Exception as e: print("META_ERROR",repr(e))
urls["june2026"]=base+"/dataset/997acaa5-afe0-49d9-b333-dcf84584603d/resource/"+resource+"/download/opendata_monthly_ae_multiple_attendances_202606.csv"
urls["june2025"]=base+"/dataset/997acaa5-afe0-49d9-b333-dcf84584603d/resource/"+resource+"/download/opendata_monthly_ae_multiple_attendances_202506.csv"
for label,url in urls.items():
    try:
        raw=get(url); rows=list(csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))))
        print("REPEAT_JSON="+json.dumps({"label":label,"url":url,"sha256":hashlib.sha256(raw).hexdigest(),"rows":rows}))
    except Exception as e: print("REPEAT_ERROR",label,repr(e))
