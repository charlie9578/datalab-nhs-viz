"use strict";

const { visits, weekMinutes } = window.wardData;
const el = id => document.getElementById(id);
const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const number = new Intl.NumberFormat("en-GB");
const percent = new Intl.NumberFormat("en-GB", { style: "percent", maximumFractionDigits: 1 });
const lastDeparture = Math.max(...visits.map(visit => visit.departure));
const recentExitMinutes = 60;
const zoneIds = ["arrival", "wait", "treatment", "exit"];
const labels = ["At reception", "In the waiting room", "In care", "Left A&E"];
const shortDischarge = {
  "Admission to same Hospital": "Admitted to the hospital",
  "Discharged Home or to usual Place of Residence": "Discharged home or to usual residence",
  "Transferred to Other Hospital/Service": "Transferred to another hospital or service",
};
const shirts = ["#80bfaf", "#e4bb80", "#cf917b", "#8eacd3", "#b49cd2", "#e0a9bd"];
const skinTones = ["#d39a78", "#aa755b", "#845541", "#eab89a", "#604133", "#bf8969"];
const buttons = new Map();
let minute = 8 * 60;
let timer = null;
let selected = null;
let renderedTotal = -1;

function timestamp(value) {
  return {
    day: dayNames[Math.floor(value / 1440) % 7],
    date: Math.floor(value / 1440) + 1,
    clock: String(Math.floor(value / 60) % 24).padStart(2, "0") + ":" + String(value % 60).padStart(2, "0"),
  };
}

function timeLabel(value) {
  const time = timestamp(value);
  return time.day.slice(0, 3) + " " + time.date + " Jun, " + time.clock;
}

function duration(value) {
  const hours = Math.floor(value / 60);
  return (hours ? hours + " h " : "") + value % 60 + " min";
}

function phase(visit, at) {
  if (at < visit.arrival) return -1;
  if (at < visit.registered) return 0;
  if (at < visit.treated) return 1;
  if (at < visit.departure) return 2;
  return 3;
}

function figure(visit) {
  if (buttons.has(visit.id)) return buttons.get(visit.id);
  const button = document.createElement("button");
  const body = document.createElement("span");
  const face = document.createElement("span");
  const older = visit.age === "65-74" || visit.age === "75 plus";
  button.type = "button";
  button.className = "ward-figure" + (visit.age === "Under 18" ? " child" : "");
  button.style.setProperty("--shirt", shirts[(visit.id * 13 + Math.floor(visit.id / 7)) % shirts.length]);
  button.style.setProperty("--skin", skinTones[(visit.id * 17 + Math.floor(visit.id / 5)) % skinTones.length]);
  button.style.setProperty("--hair", older ? "#bfb6a5" : ["#2b2926", "#634739", "#866039"][visit.id % 3]);
  body.className = "figure-body";
  face.className = "figure-face";
  button.append(body, face);
  button.setAttribute("aria-label", "Follow visit " + visit.id);
  button.title = "Visit " + visit.id;
  button.onclick = () => {
    selected = visit;
    render();
  };
  buttons.set(visit.id, button);
  return button;
}

function renderVisit() {
  el("visitDetails").hidden = !selected;
  el("visitPrompt").hidden = Boolean(selected);
  el("visitTitle").textContent = selected ? "Visit " + selected.id : "Follow a visit";
  if (!selected) return;
  const step = phase(selected, minute);
  el("visitStage").textContent = step < 0 ? "Has yet to arrive" : labels[step];
  const facts = [
    ["Age group", selected.age],
    ["Sex", selected.sex],
    ["Area deprivation", selected.deprivation],
    ["Referral source", selected.referral],
    ["Time in A&E", step < 0 ? "—" : duration(Math.min(minute, selected.departure) - selected.arrival)],
  ];
  if (step === 3) facts.push(["Destination", shortDischarge[selected.discharge] ?? selected.discharge]);
  el("visitFacts").replaceChildren(...facts.flatMap(([key, value]) => {
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = key;
    detail.textContent = value;
    return [term, detail];
  }));
  const times = [selected.arrival, selected.registered, selected.treated, selected.departure];
  el("visitPath").replaceChildren(...times.map((time, index) => {
    const item = document.createElement("li");
    item.textContent = labels[index] + (time <= minute ? " · " + timeLabel(time) : "");
    if (index === step) item.className = "current-step";
    return item;
  }));
}

function median(values) {
  values.sort((a, b) => a - b);
  const middle = Math.floor(values.length / 2);
  return duration(Math.round((values[middle] + values[Math.ceil(values.length / 2) - 1]) / 2));
}

function renderResults(completed) {
  const total = completed.length;
  if (total === renderedTotal) return;
  renderedTotal = total;
  el("resultsCount").textContent = number.format(total);
  el("resultsTitle").textContent = total === visits.length ? "The week in A&E" : "The visits so far";
  el("resultsScope").textContent = total === visits.length
    ? "All visits in the replay have ended."
    : "Statistics appear as people leave A&E.";
  el("medianStay").textContent = total ? median(completed.map(visit => visit.departure - visit.arrival)) : "—";
  el("medianWaiting").textContent = total ? median(completed.map(visit => visit.treated - visit.registered)) : "—";

  const bandCounts = [0, 0, 0, 0];
  completed.forEach(visit => bandCounts[visit.band]++);
  const bandNames = ["4 hours or less", "Over 4 to 8 hours", "Over 8 to 12 hours", "Over 12 hours"];
  el("durationBands").replaceChildren(...bandCounts.map((count, index) => {
    const row = document.createElement("div");
    const label = document.createElement("span");
    const track = document.createElement("span");
    const fill = document.createElement("i");
    const value = document.createElement("strong");
    const share = total ? count / total : 0;
    row.className = "result-band result-band-" + index;
    label.textContent = bandNames[index];
    track.className = "result-track";
    track.setAttribute("aria-hidden", "true");
    fill.style.width = share * 100 + "%";
    track.append(fill);
    value.textContent = number.format(count) + (total ? " · " + percent.format(share) : "");
    row.append(label, track, value);
    return row;
  }));

  const fields = [
    ["Age group", "age"], ["Sex", "sex"], ["Area deprivation", "deprivation"],
    ["Referral source", "referral"], ["Destination", "discharge"],
  ];
  el("completedBreakdowns").replaceChildren(...fields.map(([title, key]) => {
    const block = document.createElement("section");
    const heading = document.createElement("h3");
    const list = document.createElement("dl");
    const counts = new Map();
    heading.textContent = title;
    for (const visit of completed) {
      const category = visit[key];
      counts.set(category, (counts.get(category) ?? 0) + 1);
    }
    for (const [label, count] of [...counts].sort((a, b) => b[1] - a[1])) {
      const term = document.createElement("dt");
      const detail = document.createElement("dd");
      term.textContent = key === "discharge" ? shortDischarge[label] ?? label : label;
      detail.textContent = number.format(count) + " · " + percent.format(count / total);
      list.append(term, detail);
    }
    if (!total) {
      const empty = document.createElement("p");
      empty.textContent = "No completed visits yet.";
      block.append(heading, empty);
    } else {
      block.append(heading, list);
    }
    return block;
  }));
}

function render() {
  const groups = [[], [], [], []];
  const completed = [];
  let arrived = 0;

  for (const visit of visits) {
    const step = phase(visit, minute);
    if (step < 0) break;
    arrived++;
    if (step === 3) {
      completed.push(visit);
      if (minute - visit.departure >= recentExitMinutes) continue;
    }
    groups[step].push(visit);
  }

  const focused = document.activeElement;
  zoneIds.forEach((id, index) => {
    const zone = el(id + "Zone");
    const members = groups[index].map(visit => {
      const button = figure(visit);
      button.setAttribute("aria-pressed", selected?.id === visit.id);
      return button;
    });
    if (zone.children.length !== members.length || members.some((button, i) => zone.children[i] !== button)) {
      zone.replaceChildren(...members);
    }
    el(id + "Empty").hidden = members.length > 0;
    el(id + "Count").textContent = number.format(members.length) + (id === "exit" ? " in last hour" : "");
  });
  if (focused?.classList.contains("ward-figure") && focused.isConnected && focused !== document.activeElement) {
    focused.focus({ preventScroll: true });
  }

  const time = timestamp(minute);
  el("clockTime").textContent = time.clock;
  el("clockDate").textContent = time.day + " " + time.date + " June";
  el("wardSlider").value = minute;
  el("wardSlider").setAttribute("aria-valuetext", timeLabel(minute));
  el("visitsSoFar").textContent = number.format(arrived);
  el("visitsDeparted").textContent = number.format(completed.length);
  el("cohortStatus").textContent = minute >= lastDeparture ? "All visits in this replay have ended." :
    minute >= weekMinutes ? "Final departures from the week of 1–7 June." : "";
  renderVisit();
  renderResults(completed);
}

function pause() {
  clearInterval(timer);
  timer = null;
  el("wardPlay").textContent = "Play";
}

el("wardSlider").max = lastDeparture;
el("wardSlider").oninput = () => {
  pause();
  minute = Number(el("wardSlider").value);
  render();
};

el("wardRestart").onclick = () => {
  pause();
  minute = 0;
  selected = null;
  render();
};

el("wardPlay").onclick = () => {
  if (timer !== null) {
    pause();
    return;
  }
  if (minute >= lastDeparture) {
    minute = 0;
    selected = null;
    render();
  }
  el("wardPlay").textContent = "Pause";
  timer = setInterval(() => {
    minute = Math.min(lastDeparture, minute + 5 * Number(el("wardSpeed").value));
    render();
    if (minute === lastDeparture) pause();
  }, 260);
};

render();
