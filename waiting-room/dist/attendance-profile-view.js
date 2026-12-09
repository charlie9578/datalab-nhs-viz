"use strict";
// The headline chart compares descriptive profiles, not patient-level associations.
(() => {
  const root=document.getElementById("attendance-profile");
  if(!root)return;
  const p=window.aeAttendanceProfile;
  const el=id=>document.getElementById(id);
  if(!p||!Array.isArray(p.years)||p.years.length!==8){el("profile-status").textContent="The historical profile data could not be loaded.";return;}
  const years=p.years, first=years[0], last=years.at(-1);
  const number=new Intl.NumberFormat("en-GB");
  const percent=v=>Number.isFinite(v)?(v*100).toFixed(1)+"%":"—";
  const sum=o=>Object.values(o||{}).reduce((a,b)=>a+b,0);
  const normal=s=>s.toLowerCase().replace(/[^a-z0-9]/g,"");
  const count=(m,y,test)=>Object.entries(p.metrics[m]?.[y]||{}).reduce((a,[k,v])=>a+(test(normal(k))?v:0),0);
  const has=(m,test)=>Object.keys(p.metrics[m]?.[first]||{}).concat(Object.keys(p.metrics[m]?.[last]||{})).some(k=>test(normal(k)));
  const share=(m,y,test)=>{const n=sum(p.metrics[m]?.[y]);return n>0?count(m,y,test)/n:NaN};
  const oldAge=k=>["75plus","75andabove","75andover","75"].includes(k);
  const most=k=>k==="1";
  const self=k=>k==="selfreferral";
  const admitted=k=>k==="admissiontosamehospital";
  const specs=[
    {key:"activity",label:"Attendance volume",metric:"Annual attendances",test:null},
    {key:"age",label:"Age",metric:"Aged 75 and over",test:oldAge},
    {key:"deprivation",label:"Deprivation",metric:"Most deprived fifth",test:most},
    {key:"sex",label:"Sex",metric:"Recorded female",test:k=>k==="female"},
    {key:"referral",label:"Referral source",metric:"Self-referral",test:self},
    {key:"destination",label:"Destination",metric:"Admitted to same hospital",test:admitted}
  ];
  const value=(s,y)=>s.key==="activity"?p.activity[y]?.total:has(s.key,s.test)?share(s.key,y,s.test):NaN;
  const formatted=(s,v)=>s.key==="activity"?(Number.isFinite(v)?number.format(v):"—"):percent(v);
  const delta=(s,a,b)=>!Number.isFinite(a)||!Number.isFinite(b)?"Data not loaded":s.key==="activity"?(b>=a?"+":"")+((b/a-1)*100).toFixed(1)+"%":(b>=a?"+":"")+((b-a)*100).toFixed(1)+" percentage points";
  const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
  const svgns="http://www.w3.org/2000/svg";
  const svg=(tag,attrs,text)=>{const n=document.createElementNS(svgns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;return n};
  const available=s=>Number.isFinite(value(s,first))&&Number.isFinite(value(s,last));
  const summary=el("profile-summary");
  for(const s of specs){
    const a=value(s,first),b=value(s,last);
    const item=make("div","profile-summary-item");
    item.append(make("span","profile-label",s.label),make("span","profile-measure",s.metric));
    const vals=make("div","profile-values");
    vals.append(make("span","",formatted(s,a)),make("span","profile-arrow","→"),make("strong","",formatted(s,b)));
    item.append(vals,make("span","profile-delta",delta(s,a,b)));
    summary.append(item);
  }
  const activity=p.activity[first],end=p.activity[last];
  el("profile-observation").textContent="Across the reported Type 1 activity, total attendances changed by "+((end.total/activity.total-1)*100).toFixed(1)+"% between "+first+" and "+last+", while the share exceeding four hours rose from "+percent(activity.over4/activity.total)+" to "+percent(end.over4/end.total)+". The composition of attendances is a separate question.";
  const controls=el("profile-controls");
  let buttons=[];
  for(const s of specs){const b=make("button","",s.label);b.type="button";b.dataset.profile=s.key;b.disabled=!available(s);b.setAttribute("aria-pressed","false");b.addEventListener("click",()=>render(s));controls.append(b);buttons.push(b);}
  const nice=k=>({"75 plus":"75 and over","1":"1 · Most deprived","5":"5 · Least deprived","Discharged Home or to usual Place of Residence":"Home / usual residence","Transferred to Other Hospital/Service":"Transferred to other hospital/service","Flow Navigation Centre/Virtual Clinic":"Flow navigation / virtual clinic"}[k]||k);
  function render(s){
    buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.profile===s.key)));
    const plot=el("profile-trend"),table=el("profile-breakdown"),caption=el("profile-chart-caption");
    plot.replaceChildren();table.replaceChildren();
    const values=years.map(y=>value(s,y)),isVolume=s.key==="activity";
    const max=isVolume?Math.ceil(Math.max(...values.filter(Number.isFinite))/250000)*250000:1;
    const x=i=>54+i*74,y=v=>152-v/max*125;
    plot.setAttribute("aria-label",s.metric+": "+years.map((yr,i)=>yr+" "+formatted(s,values[i])).join("; "));
    plot.append(svg("title",{},s.metric+" by calendar year"));
    for(const q of [0,.25,.5,.75,1]){
      plot.append(svg("line",{x1:54,x2:572,y1:y(q*max),y2:y(q*max),class:"act-grid"}),svg("text",{x:47,y:y(q*max)+4,"text-anchor":"end"},isVolume?(q*max/1e6).toFixed(2)+"m":Math.round(q*100)+"%"));
    }
    let path="",prev=false;values.forEach((v,i)=>{plot.append(svg("text",{x:x(i),y:171,"text-anchor":"middle"},years[i]));if(!Number.isFinite(v)){prev=false;return;}path+=(prev?"L":"M")+x(i)+","+y(v);prev=true;});
    plot.append(svg("path",{d:path,stroke:"var(--accent)","stroke-width":2.5,fill:"none"}));
    values.forEach((v,i)=>{if(Number.isFinite(v)){const c=svg("circle",{cx:x(i),cy:y(v),r:4,fill:"var(--accent)"});c.append(svg("title",{},years[i]+": "+formatted(s,v)));plot.append(c);}});
    el("profile-chart-title").textContent=s.metric+", "+first+"–"+last;
    caption.textContent=isVolume?"Count of recorded Type 1 attendances with valid four-hour counts; the pandemic-related drop is visible.":"Share of counted attendances in this source, including recorded unknown categories in the denominator where present.";
    const head=make("thead"),tr=make("tr");tr.append(make("th","","Measure"));for(const yr of years){const th=make("th","",yr);th.scope="col";tr.append(th);}head.append(tr);table.append(head);const body=make("tbody");
    function row(label,values){const r=make("tr"),th=make("th","",label);th.scope="row";r.append(th,...values.map(v=>make("td","",v)));body.append(r);}
    if(isVolume){
      row("Attendances",years.map(y=>number.format(p.activity[y].total)));
      row("Over four hours",years.map(y=>percent(p.activity[y].over4/p.activity[y].total)));
    }else{
      const categories=[...new Set(years.flatMap(y=>Object.keys(p.metrics[s.key]?.[y]||{})))];
      const ageOrder=["Under 18","18-24","25-39","40-64","65-74","75 plus","Unknown"];
      categories.sort((a,b)=>s.key==="age"?((ageOrder.indexOf(a)<0?99:ageOrder.indexOf(a))-(ageOrder.indexOf(b)<0?99:ageOrder.indexOf(b))):a==="Unknown"?1:b==="Unknown"?-1:a.localeCompare(b,undefined,{numeric:true}));
      for(const k of categories)row(nice(k),years.map(y=>{const n=sum(p.metrics[s.key]?.[y]);return n?percent((p.metrics[s.key][y][k]||0)/n):"—";}));
      row("Counted attendances",years.map(y=>number.format(sum(p.metrics[s.key][y]))));
    }
    table.append(body);
  }
  render(specs[0]);
  el("profile-status").textContent=p.partial?"Age, sex and activity use the original data bundle. Historical deprivation, referral and destination extracts have not been loaded; their comparisons are deliberately left blank.":"All six comparisons are based on the published PHS source extracts. Select a measure in the expanded view to see the annual trend and every available category.";
  const coverage=el("profile-coverage");
  if(p.coverage){
    const t=make("table"),thead=make("thead"),tr=make("tr");tr.append(make("th","","Source"),make("th","",first+" counted"),make("th","",last+" counted"));thead.append(tr);t.append(thead);const tb=make("tbody");for(const [key,v] of Object.entries(p.coverage)){const r=make("tr");r.append(make("th","",key),make("td","",number.format(v[first]?.count||0)),make("td","",number.format(v[last]?.count||0)));tb.append(r);}t.append(tb);coverage.append(t);
  }
})();
