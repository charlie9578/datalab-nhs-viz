"""Offline smoke test only. No synthetic results are saved in review outputs."""
import tempfile
from pathlib import Path
import numpy as np
import pandas as pd
from tail_analysis import run, FIELDS, START, END
from capacity_analysis import run as capacity_run

rng=np.random.default_rng(42)
with tempfile.TemporaryDirectory() as tmp:
    tmp=Path(tmp); rows=[]; beds=[]
    for j in range(7):
        site=f'A{j+100}H'
        for t,date in enumerate(pd.date_range(START,END,freq='W-SUN')):
            n=int(rng.integers(500,1500)); scale=2.4+j*.2; shape=1.25
            base=np.exp(-(np.array([4,8,12])/scale)**shape); slow=np.exp(-(np.array([4,8,12])/(scale*3))**shape)
            weight=np.clip(.15+.10*np.sin(t/9)+.25*(t>100)+rng.normal(0,.05),0,1)
            s=(1-weight)*base+weight*slow
            a,b,c,e=rng.multinomial(n,[1-s[0],s[0]-s[1],s[1]-s[2],s[2]])
            rows.append(dict(WeekEndingDate=int(date.strftime('%Y%m%d')),DepartmentType='Type 1',AttendanceCategory='All',TreatmentLocation=site,HBT='test',**dict(zip(FIELDS,[n,b+c+e,c+e,e]))))
        for q in pd.period_range('2023Q2','2026Q4',freq='Q'):
            avail=200+j*25+rng.uniform(0,20); occ=avail*rng.uniform(.84,.99)
            beds.append(dict(Location=site,Quarter=str(q),SpecialtyName='All Acute',AllStaffedBeddays=avail*90,TotalOccupiedBeddays=occ*90,AverageAvailableStaffedBeds=avail,AverageOccupiedBeds=occ))
    pd.DataFrame(rows).to_csv(tmp/'weekly.csv',index=False);pd.DataFrame(beds).to_csv(tmp/'beds.csv',index=False)
    d,t,s,a,c=run(tmp/'weekly.csv',out=tmp/'out')
    assert (d.n==d[['n0_4','n4_8','n8_12','n12_plus']].sum(axis=1)).all()
    assert np.allclose(t[['scale_4_8','scale_8_12','scale_12_plus']].sum(axis=1),1)
    assert np.allclose(t[['mixture_4_8','mixture_8_12','mixture_12_plus']].sum(axis=1),1)
    assert t.date.min()>pd.Timestamp('2025-05-11')
    p,r=capacity_run(tmp/'weekly.csv',tmp/'beds.csv',out=tmp/'out');assert len(p)>0 and len(r)>0
    print('Synthetic smoke test passed; temporary outputs removed.')
