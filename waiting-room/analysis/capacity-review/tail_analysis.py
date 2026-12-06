"""Review: observed Scottish Type 1 A&E episode duration bands.
No website writes. Models predict conditional tail composition, given observed 4h count.
"""
from pathlib import Path
import argparse
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy.optimize import minimize

WEEKLY_URL = 'https://www.opendata.nhs.scot/dataset/0d57311a-db66-4eaa-bd6d-cc622b6cbdfa/resource/a5f7ca94-c810-41b5-a7c9-25c18d43e5a4/download/weekly_ae_activity_20261122.csv'
FIELDS = ['NumberOfAttendancesEpisode', 'NumberOver4HoursEpisode', 'NumberOver8HoursEpisode', 'NumberOver12HoursEpisode']
BANDS = ['n0_4','n4_8','n8_12','n12_plus']
BASE_END = pd.Timestamp('2024-05-12')
TUNE_END = pd.Timestamp('2025-05-11')
END = pd.Timestamp('2026-11-22')
START = pd.Timestamp('2023-05-14')
EPS = 1e-10


def load_weekly(path=WEEKLY_URL, lookup=None):
    raw = pd.read_csv(path, low_memory=False)
    raw['date'] = pd.to_datetime(raw.WeekEndingDate.astype(str), format='%Y%m%d', errors='raise')
    d = raw.loc[raw.DepartmentType.eq('Type 1') & raw.AttendanceCategory.eq('All') & raw.TreatmentLocation.str.fullmatch(r'[A-Z]\d{3}[A-Z]', na=False) & raw.date.between(START, END)].copy()
    if d.duplicated(['TreatmentLocation','date']).any():
        raise ValueError('Duplicate hospital-week; check aggregation/category filters')
    d = d.rename(columns=dict(zip(FIELDS, ['n','n4','n8','n12'])))
    for c in ['n','n4','n8','n12']:
        d[c] = pd.to_numeric(d[c], errors='coerce')
    valid = d.n.gt(0) & d.n.ge(d.n4) & d.n4.ge(d.n8) & d.n8.ge(d.n12) & d.n12.ge(0)
    valid &= (d[['n','n4','n8','n12']] % 1 == 0).all(axis=1)
    print(f'Eligible rows: {len(d):,}; excluded invalid/missing counts: {(~valid).sum():,}')
    d = d.loc[valid].rename(columns={'TreatmentLocation':'site','HBT':'board'}).copy()
    if d.empty: raise ValueError('No valid hospital-weeks after filtering')
    d[BANDS] = np.column_stack([d.n-d.n4,d.n4-d.n8,d.n8-d.n12,d.n12])
    for h in [4,8,12]: d[f'p{h}'] = d[f'n{h}']/d.n
    d['r8_4'] = d.n8/d.n4.replace(0,np.nan)
    d['r12_8'] = d.n12/d.n8.replace(0,np.nan)
    d['r12_4'] = d.n12/d.n4.replace(0,np.nan)
    d['hospital'] = d.site
    if lookup:
        names = pd.read_csv(lookup).drop_duplicates('HospitalCode').set_index('HospitalCode').HospitalName
        d['hospital'] = d.site.map(names).fillna(d.site)
    return d.sort_values(['site','date']).reset_index(drop=True)


def band_probs(s):
    s = np.asarray(s)
    return np.stack([1-s[...,0],s[...,0]-s[...,1],s[...,1]-s[...,2],s[...,2]], axis=-1)


def survival(shape, scale):
    return np.exp(-(np.array([4.,8.,12.])/scale)**shape)


def fit_baselines(d):
    rows=[]
    for site,g in d[d.date.le(BASE_END)].groupby('site'):
        if len(g)<40 or g.n4.sum()<100: continue
        counts=g[BANDS].sum().to_numpy(float)
        def loss(z):
            return -np.dot(counts,np.log(np.clip(band_probs(survival(*np.exp(z))),EPS,1)))/counts.sum()
        fit=minimize(loss,np.log([1.,3.]),method='L-BFGS-B',bounds=[(-2.3,2.3),(-2.3,4.6)])
        if not fit.success: continue
        shape,scale=np.exp(fit.x)
        rows.append(dict(site=site,shape=shape,scale=scale,baseline_weeks=len(g),baseline_loss=fit.fun))
    return pd.DataFrame(rows,columns=['site','shape','scale','baseline_weeks','baseline_loss'])


def predictions(d,k):
    """Common Weibull shape by site. Both models conditioned on same observed p4.
    Mixture uses base + k-times-slower components; outside their attainable
    p4 range revert to the scaling model (flagged, no mixture advantage).
    """
    shape=d['shape'].to_numpy(); scale=d['scale'].to_numpy()
    p=np.clip(d.p4.to_numpy(),EPS,1-EPS)
    s_scaled=p[:,None]**(np.array([1.,2.,3.])[None,:]**shape[:,None])
    base=np.exp(-(np.array([4.,8.,12.])[None,:]/scale[:,None])**shape[:,None])
    slow=np.exp(-(np.array([4.,8.,12.])[None,:]/(k*scale[:,None]))**shape[:,None])
    support=(p>=base[:,0]) & (p<=slow[:,0]) & (slow[:,0]-base[:,0]>EPS)
    mix_weight=np.clip((p-base[:,0])/np.maximum(slow[:,0]-base[:,0],EPS),0,1)
    mixture=np.where(support[:,None],base*(1-mix_weight[:,None])+slow*mix_weight[:,None],s_scaled)
    def conditional(s):
        q=np.clip(band_probs(s)[:,1:]/p[:,None],EPS,1)
        return q/q.sum(axis=1,keepdims=True)
    return conditional(s_scaled),conditional(mixture),support,mix_weight


def score(d,q):
    return -(d[BANDS[1:]].to_numpy()*np.log(np.clip(q,EPS,1))).sum(axis=1)


def compare_models(d):
    baseline=fit_baselines(d)
    x=d.merge(baseline,on='site',validate='many_to_one')
    tune=x.loc[x.date.gt(BASE_END)&x.date.le(TUNE_END)&x.n4.gt(0)].copy()
    test=x.loc[x.date.gt(TUNE_END)&x.n4.gt(0)].copy()
    if tune.empty or test.empty: raise ValueError('Need baseline, tuning and held-out weeks in configured date ranges')
    grid=np.geomspace(1.05,10,100)
    scores=[]
    for k in grid:
        a,b,s,_=predictions(tune,k)
        scores.append(dict(k=k,loss=score(tune,b).sum()/tune.n4.sum(),support=s.mean()))
    tuning=pd.DataFrame(scores)
    k=float(tuning.loc[tuning.loss.idxmin(),'k'])
    a,b,s,w=predictions(test,k)
    test['loss_scale']=score(test,a); test['loss_mixture']=score(test,b)
    test['mixture_supported']=s; test['mixture_weight_model_only']=np.where(s,w,np.nan)
    for j,label in enumerate(['4_8','8_12','12_plus']):
        test[f'scale_{label}']=a[:,j]; test[f'mixture_{label}']=b[:,j]
    test['gain']=test.loss_scale-test.loss_mixture
    report=[]
    for name,g in [('all',test),('within mixture support',test[test.mixture_supported])]:
        if g.empty: continue
        report.append(dict(sample=name,site_weeks=len(g),sites=g.site.nunique(),breaches=g.n4.sum(),scale_logloss=g.loss_scale.sum()/g.n4.sum(),mixture_logloss=g.loss_mixture.sum()/g.n4.sum(),gain_per_breach=g.gain.sum()/g.n4.sum(),k=k))
    rng=np.random.default_rng(481); totals=test.groupby('site')[['gain','n4']].sum().to_numpy()
    draws=totals[rng.integers(0,len(totals),(2000,len(totals)))].sum(axis=1)
    ci=np.quantile(draws[:,0]/draws[:,1],[.025,.975])
    summary=pd.DataFrame(report); summary['all_site_bootstrap_low']=ci[0]; summary['all_site_bootstrap_high']=ci[1]
    return baseline,tuning,test,summary


def clustering(d, permutations=999):
    """Descriptive temporal clustering of unusually severe hospital-weeks.
    Fixed rule from prior 52 weeks; shuffle labels within site/calendar quarter
    to preserve local prevalence. Serial dependence can have other causes.
    """
    chunks=[]
    for site,g in d.groupby('site'):
        g=g.set_index('date').sort_index().copy()
        prior=g[['p4','r12_4']].rolling('364D',closed='left',min_periods=40).quantile(.9)
        g['p4_cut']=prior.p4; g['tail_cut']=prior.r12_4
        g=g.dropna(subset=['p4_cut','tail_cut','r12_4'])
        g=g[g.n4.ge(30)].copy()
        g['alert']=(g.p4>g.p4_cut)&(g.r12_4>g.tail_cut)
        chunks.append(g.reset_index())
    x=pd.concat(chunks,ignore_index=True).sort_values(['site','date']).reset_index(drop=True)
    if x.empty: raise ValueError('No eligible rolling-baseline weeks')
    consecutive=(x.site.eq(x.site.shift()) & x.date.diff().eq(pd.Timedelta(days=7))).to_numpy()[1:]
    labels=x.alert.to_numpy()
    groups=list(x.groupby(['site',x.date.dt.to_period('Q')]).indices.values())
    def pairs(v): return int(np.sum(v[1:] & v[:-1] & consecutive))
    obs=pairs(labels); rng=np.random.default_rng(482); null=[]
    for _ in range(permutations):
        shuffled=labels.copy()
        for ix in groups: shuffled[ix]=rng.permutation(labels[ix])
        null.append(pairs(shuffled))
    null=np.array(null)
    summary=pd.DataFrame([dict(eligible=len(x),alerts=int(labels.sum()),observed_adjacent_alert_pairs=obs,null_mean=null.mean(),null_p95=np.quantile(null,.95),permutation_p=(1+(null>=obs).sum())/(1+len(null)))])
    return x,summary,null


def plots(d,test,alerts,out):
    out=Path(out); out.mkdir(parents=True,exist_ok=True)
    m=d.assign(month=d.date.dt.to_period('M').dt.to_timestamp()).groupby('month')[['n','n4','n8','n12']].sum()
    m=m.iloc[1:-1]
    fig,ax=plt.subplots(figsize=(10,5))
    for label,num,den in [('8h+ | 4h+','n8','n4'),('12h+ | 8h+','n12','n8'),('12h+ | 4h+','n12','n4')]: ax.plot(m.index,100*m[num]/m[den].replace(0,np.nan),label=label)
    ax.set(ylabel='Conditional share (%)',title='Severity of prolonged attendances (Type 1 site-weeks)');ax.legend();fig.tight_layout();fig.savefig(out/'conditional_trends.png',dpi=160);plt.close(fig)
    fig,ax=plt.subplots(figsize=(9,6)); sc=ax.scatter(100*d.p4,100*d.r12_4,c=d.date.dt.year,s=8,alpha=.35);fig.colorbar(sc,ax=ax,label='Year');ax.set(xlabel='Attendances exceeding 4h (%)',ylabel='4h breaches exceeding 12h (%)',title='Hospital-week tail severity (shared denominator; descriptive)');fig.tight_layout();fig.savefig(out/'tail_scatter.png',dpi=160);plt.close(fig)
    fig,ax=plt.subplots(figsize=(8,6));ax.scatter(100*test.scale_12_plus,100*test.r12_4,s=8,alpha=.25,label='Scale');ax.scatter(100*test.mixture_12_plus,100*test.r12_4,s=8,alpha=.25,label='Mixture');ax.plot([0,100],[0,100],'--',color='grey');ax.set(xlim=(0,100),ylim=(0,100),xlabel='Predicted share of breaches >12h (%)',ylabel='Observed share (%)',title='Held-out weeks: predicted versus observed tail');ax.legend();fig.tight_layout();fig.savefig(out/'heldout_predictions.png',dpi=160);plt.close(fig)
    fig,ax=plt.subplots(figsize=(11,6));sites=sorted(alerts.site.unique());ix={s:i for i,s in enumerate(sites)};a=alerts[alerts.alert];ax.scatter(a.date,a.site.map(ix),s=14);ax.set_yticks(range(len(sites)),sites,fontsize=7);ax.set(title='Unusually severe weeks by site (rolling thresholds)',xlabel='Week ending');fig.tight_layout();fig.savefig(out/'alert_timeline.png',dpi=160);plt.close(fig)


def run(weekly=WEEKLY_URL,lookup=None,out='review_outputs'):
    out=Path(out);out.mkdir(parents=True,exist_ok=True)
    d=load_weekly(weekly,lookup);baseline,tuning,test,summary=compare_models(d);alerts,cluster,null=clustering(d)
    for name,frame in [('weekly_indicators',d),('baseline_fits',baseline),('mixture_tuning',tuning),('heldout_predictions',test),('model_comparison',summary),('weekly_alerts',alerts),('alert_clustering',cluster)]:frame.to_csv(out/f'{name}.csv',index=False)
    plots(d,test,alerts,out);print(summary.to_string(index=False));print(cluster.to_string(index=False));return d,test,summary,alerts,cluster

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--weekly',default=WEEKLY_URL);p.add_argument('--lookup');p.add_argument('--out',default='review_outputs');a=p.parse_args();run(a.weekly,a.lookup,a.out)
