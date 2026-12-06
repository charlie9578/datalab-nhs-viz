"""Quarterly within-hospital capacity sensitivity analysis; not a causal model."""
import argparse
from pathlib import Path
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf
import matplotlib.pyplot as plt
from tail_analysis import load_weekly, WEEKLY_URL, START, END

BEDS_URL='https://www.opendata.nhs.scot/dataset/554b0e7a-ccac-4bb6-82db-1a8b306fcb36/resource/f272bb7d-5320-4491-84c1-614a2c064007/download/beds_by_nhs_board_of_treatment_and_specialty.csv'


def panel_from_weekly(d,beds_path=BEDS_URL):
    d=d.copy();d['quarter']=d.date.dt.to_period('Q')
    d=d[(d.date-pd.Timedelta(days=6)).dt.to_period('Q').eq(d.quarter)]
    def expected(q):
        sundays=pd.date_range(q.start_time,q.end_time,freq='W-SUN')
        return len(sundays[sundays-pd.Timedelta(days=6)>=q.start_time])
    q=d.groupby(['site','quarter']).agg(n=('n','sum'),n4=('n4','sum'),n8=('n8','sum'),n12=('n12','sum'),weeks=('date','nunique')).reset_index()
    q=q[(q.quarter.map(expected)==q.weeks)&q.quarter.map(lambda x:x.start_time>=START and x.end_time.normalize()<=END)].copy()
    q['quarter']=q.quarter.astype(str)
    b=pd.read_csv(beds_path,low_memory=False);b=b[b.SpecialtyName.eq('All Acute')].rename(columns={'Location':'site','Quarter':'quarter'})
    b=b[b.site.isin(q.site)&b.quarter.isin(q.quarter)]
    cols=['AllStaffedBeddays','TotalOccupiedBeddays','AverageAvailableStaffedBeds','AverageOccupiedBeds']
    for c in cols:b[c]=pd.to_numeric(b[c],errors='coerce')
    if b.duplicated(['site','quarter']).any():raise ValueError('Multiple All Acute rows per site-quarter; resolve before joining')
    p=q.merge(b[['site','quarter',*cols]],how='left',on=['site','quarter'],validate='one_to_one',indicator=True)
    print('Unmatched site-quarters:',p.loc[p._merge.ne('both'),'site'].value_counts().to_dict())
    p=p.dropna(subset=cols).copy();p=p[p.AllStaffedBeddays.gt(0)&p.TotalOccupiedBeddays.ge(0)&p.AverageAvailableStaffedBeds.gt(0)].copy()
    p['occupancy']=100*p.TotalOccupiedBeddays/p.AllStaffedBeddays
    p['headroom']=p.AverageAvailableStaffedBeds-p.AverageOccupiedBeds
    p['log_demand']=np.log(p.n/p.weeks)
    p['p4']=100*p.n4/p.n;p['p12']=100*p.n12/p.n;p['tail']=100*p.n12/p.n4.replace(0,np.nan)
    return p


def regress(p):
    rows=[]
    specs=[('demand_only','log_demand',None),('occupancy_linear','log_demand + occupancy',None),('occupancy_hinge_92','log_demand + occupancy + hinge',92),('occupancy_hinge_95','log_demand + occupancy + hinge',95),('occupancy_and_bed_count','log_demand + occupancy + log_beds',None)]
    for subset,d in [('all',p),('occupancy_le_100',p[p.occupancy.le(100)])]:
        d=d.copy();d['log_beds']=np.log(d.AverageAvailableStaffedBeds)
        for response in ['p4','p12','tail']:
            x=d.dropna(subset=[response,'occupancy','log_demand','log_beds']).copy()
            if x.site.nunique()<5 or x.quarter.nunique()<4:continue
            for label,rhs,knot in specs:
                if knot is not None:
                    x['hinge']=(x.occupancy-knot).clip(lower=0)
                    if x.hinge.eq(0).all() or x.occupancy.ge(knot).all():continue
                formula=f'{response} ~ {rhs} + C(site) + C(quarter)'
                model=smf.ols(formula,x)
                if np.linalg.matrix_rank(model.exog)<model.exog.shape[1] or len(x)<=model.exog.shape[1]:continue
                fit=model.fit(cov_type='cluster',cov_kwds={'groups':x.site},use_t=True)
                ci=fit.conf_int()
                for term in rhs.split(' + '):
                    rows.append(dict(sample=subset,response=response,model=label,term=term,estimate=fit.params[term],ci_low=ci.loc[term,0],ci_high=ci.loc[term,1],n=len(x),sites=x.site.nunique(),r2=fit.rsquared))
    return pd.DataFrame(rows)


def run(weekly=WEEKLY_URL,beds=BEDS_URL,lookup=None,out='review_outputs'):
    out=Path(out);out.mkdir(parents=True,exist_ok=True)
    p=panel_from_weekly(load_weekly(weekly,lookup),beds)
    if p.empty:raise ValueError('No matched complete quarters')
    results=regress(p);p.to_csv(out/'capacity_panel.csv',index=False);results.to_csv(out/'capacity_models.csv',index=False)
    fig,ax=plt.subplots(figsize=(8,5));ax.scatter(p.occupancy,p.p12,s=13,alpha=.5);ax.set(xlabel='Average acute bed occupancy (%)',ylabel='Attendances exceeding 12h (%)',title='Hospital-quarter occupancy and extreme durations (unadjusted)');fig.tight_layout();fig.savefig(out/'occupancy_scatter.png',dpi=160);plt.close(fig)
    print(f'Matched {len(p)} hospital-quarters, {p.site.nunique()} sites; >100% occupancy rows: {(p.occupancy>100).sum()}');print(results.to_string(index=False));return p,results

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--weekly',default=WEEKLY_URL);p.add_argument('--beds',default=BEDS_URL);p.add_argument('--lookup');p.add_argument('--out',default='review_outputs');a=p.parse_args();run(a.weekly,a.beds,a.lookup,a.out)
