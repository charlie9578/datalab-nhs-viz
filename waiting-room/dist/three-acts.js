"use strict";
// Constructed examples: all days have 246 fictional arrivals and every scenario
// exactly matches the four observed weekly counts. Not a causal operations model.
(() => {
  const root = document.getElementById("alternative-week");
  if (!root) return;
  const scenarios = [
  {
    "key": "steady",
    "label": "Persistent pressure",
    "daily": [
      29,
      29,
      29,
      30,
      29,
      29,
      29
    ],
    "stages": [
      6,
      4,
      0
    ],
    "lead": "What if the department was under pressure throughout the week?",
    "description": "Longer visits are spread fairly evenly. Reduced staffing or treatment capacity could slow throughput even without an increase in attendance volume.",
    "research": "<a href=\"https://www.bmj.com/content/319/7203/155\">Bagust and colleagues (1999)</a> used a stochastic hospital-bed model to show how shortages become more frequent as spare capacity shrinks. This is a mechanism, not an estimated threshold for Glasgow.",
    "need": "Staffed treatment spaces, shift-level resources, arrival and care-stage timestamps.",
    "days": [
      [
        137,
        80,
        27,
        2
      ],
      [
        137,
        80,
        27,
        2
      ],
      [
        137,
        80,
        27,
        2
      ],
      [
        137,
        79,
        27,
        3
      ],
      [
        137,
        80,
        27,
        2
      ],
      [
        137,
        80,
        27,
        2
      ],
      [
        137,
        80,
        27,
        2
      ]
    ]
  },
  {
    "key": "surge",
    "label": "Surges of demand",
    "daily": [
      8,
      12,
      20,
      72,
      65,
      17,
      10
    ],
    "stages": [
      7,
      3,
      0
    ],
    "lead": "What if the same weekly demand arrived in bursts?",
    "description": "Most very long visits are concentrated on two days. At the same processing rate, an arrival burst can leave a backlog that persists after arrivals return to normal. Identical daily totals can conceal hourly peaks too.",
    "research": "The same <a href=\"https://www.bmj.com/content/319/7203/155\">capacity study</a> illustrates why variable demand requires headroom. For example, in a simple queue with capacity for 10 arrivals an hour, 15 arrivals an hour for four hours adds 20 people to the backlog.",
    "need": "Hourly arrivals, departures, occupancy and effective capacity, rather than the weekly total.",
    "days": [
      [
        150,
        88,
        7,
        1
      ],
      [
        148,
        86,
        11,
        1
      ],
      [
        143,
        83,
        19,
        1
      ],
      [
        110,
        64,
        67,
        5
      ],
      [
        114,
        67,
        60,
        5
      ],
      [
        145,
        84,
        16,
        1
      ],
      [
        149,
        87,
        9,
        1
      ]
    ]
  },
  {
    "key": "diagnostics",
    "label": "More investigations",
    "daily": [
      26,
      28,
      33,
      31,
      28,
      32,
      26
    ],
    "stages": [
      1,
      9,
      0
    ],
    "lead": "What if the work required by each attendance changed?",
    "description": "The same durations could include more assessment, imaging, test results and treatment. Patient mix, age and clinical pathways may change the work a department needs to do. That does not make unnecessary delays harmless.",
    "research": "An <a href=\"https://pmc.ncbi.nlm.nih.gov/articles/PMC5668984/\">Oxford emergency department study (2017)</a> found that older age and multiple types of diagnostic investigation were among the factors associated with exceeding four hours.",
    "need": "Linked acuity, diagnosis, investigations, treatment timestamps and outcomes.",
    "days": [
      [
        139,
        81,
        24,
        2
      ],
      [
        138,
        80,
        26,
        2
      ],
      [
        134,
        79,
        30,
        3
      ],
      [
        136,
        79,
        29,
        2
      ],
      [
        138,
        80,
        26,
        2
      ],
      [
        135,
        79,
        30,
        2
      ],
      [
        139,
        81,
        24,
        2
      ]
    ]
  },
  {
    "key": "beds",
    "label": "Waiting for a ward",
    "daily": [
      10,
      15,
      20,
      28,
      38,
      45,
      48
    ],
    "stages": [
      1,
      3,
      6
    ],
    "lead": "What if the bottleneck was outside A&amp;E?",
    "description": "People requiring admission remain in the department while suitable ward beds are unavailable. Inpatient discharge delays can reduce capacity further upstream, including when support in the community is not available.",
    "research": "A <a href=\"https://pmc.ncbi.nlm.nih.gov/articles/PMC7691811/\">daily-data study in England (2020)</a> found a nonlinear association between inpatient bed occupancy and long A&amp;E stays, alongside associations with shortfalls in ward discharges.",
    "need": "Decision-to-admit and transfer times, staffed ward beds, discharge and community-care data.",
    "days": [
      [
        149,
        87,
        9,
        1
      ],
      [
        146,
        85,
        14,
        1
      ],
      [
        143,
        83,
        19,
        1
      ],
      [
        138,
        80,
        26,
        2
      ],
      [
        131,
        77,
        35,
        3
      ],
      [
        127,
        74,
        42,
        3
      ],
      [
        125,
        73,
        44,
        4
      ]
    ]
  }
];
  const svgNS = "http://www.w3.org/2000/svg";
  const get = id => document.getElementById(id);
  const make = (tag,attrs,text) => {
    const n=document.createElementNS(svgNS,tag);
    Object.entries(attrs).forEach(([key,value])=>n.setAttribute(key,value));
    if(text!==undefined)n.textContent=text;
    return n;
  };
  const days=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const stages=["Before assessment","Assessment, investigations and care","After decision to admit"];
  function render(key) {
    const s=scenarios.find(v=>v.key===key);
    if(!s)return;
    root.querySelectorAll("[data-act-scenario]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.actScenario===key)));
    get("act-scenario-heading").textContent=s.lead.replace(/&amp;/g,"&");
    get("act-scenario-description").textContent=s.description;
    get("act-research").innerHTML=s.research;
    get("act-need").textContent=s.need;
    get("act-queue-example").hidden=key!=="surge";
    const plot=get("act-days"), baseline=167, scale=1.8;
    plot.replaceChildren();
    [0,20,40,60,80].forEach(v=>{
      plot.append(make("line",{x1:37,x2:591,y1:baseline-v*scale,y2:baseline-v*scale,class:"act-grid"}),
        make("text",{x:29,y:baseline-v*scale+4,"text-anchor":"end"},v));
    });
    s.days.forEach((d,i)=>{
      const x=50+i*78, n=d[2]+d[3], bottom=baseline-d[2]*scale;
      plot.append(make("rect",{x,y:bottom,width:45,height:d[2]*scale,fill:"var(--duration-2)"}),
        make("rect",{x,y:bottom-d[3]*scale,width:45,height:d[3]*scale,fill:"var(--duration-3)"}),
        make("text",{x:x+22.5,y:baseline-n*scale-5,"text-anchor":"middle"},n),
        make("text",{x:x+22.5,y:190,"text-anchor":"middle"},days[i]));
    });
    plot.setAttribute("aria-label",s.label+": visits lasting over eight hours by arrival day: "+s.daily.map((n,i)=>days[i]+" "+n).join(", "));
    get("act-day-counts").textContent="Over 8h by day: "+s.daily.map((n,i)=>days[i]+" "+n).join(" · ")+". Total 204.";
    const bar=get("act-stagebar"),legend=get("act-stage-key");
    bar.replaceChildren();legend.replaceChildren();
    s.stages.forEach((h,i)=>{
      if(!h)return;
      const part=document.createElement("span");part.className="act-stage-"+i;part.style.flex=String(h);part.textContent=h+"h";bar.append(part);
      const item=document.createElement("span"),swatch=document.createElement("i");swatch.className="act-stage-"+i;swatch.setAttribute("aria-hidden","true");item.append(swatch,stages[i]+": "+h+"h");legend.append(item);
    });
  }
  root.querySelectorAll("[data-act-scenario]").forEach(b=>b.addEventListener("click",()=>render(b.dataset.actScenario)));
  render(scenarios[0].key);
})();
