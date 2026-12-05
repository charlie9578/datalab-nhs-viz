"use strict";

const { visits, bands: publishedBands, weekMinutes } = window.wardData;
const bandNames = window.visitDuration.labels;
const el = id => document.getElementById(id);
const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const number = new Intl.NumberFormat("en-GB");
const percent = new Intl.NumberFormat("en-GB", { style: "percent", maximumFractionDigits: 1 });
const lastDeparture = Math.max(...visits.map(visit => visit.departure));
const flowDayCount = weekMinutes / 1440;
const recentExitMinutes = 60;
const zoneIds = ["arrival", "wait", "treatment"];
const labels = ["At reception", "In the waiting room", "In care", "Left A&E"];
const storyStages = ["Reception", "Waiting room", "In care", "Leaving A&E"];
const storyActions = ["Continue through reception", "Continue to the waiting-room scene", "Continue to the care scene", "Continue to leaving A&E", "Continue to the follow-up"];
const shortDischarge = {
  "Admission to same Hospital": "Admitted to the hospital",
  "Discharged Home or to usual Place of Residence": "Discharged home or to usual residence",
  "Transferred to Other Hospital/Service": "Transferred to another hospital or service",
};
const buttons = new Map();
const stories = window.wardStories;
const glimpses = window.wardGlimpses;
let minute = 8 * 60;
let simulatedSeconds = minute * 60;
let speed = 1;
let lastTick = 0;
let timer = null;
let storyTransition = null;
let storyAccount = null;
let storyWaitReal = 0;
let storyWaitStart = 0;
let storyPassage = "";
let selected = null;
let openingVisit = null;
let renderedTotal = -1;
let renderedArrivals = -1;
let completedPopulation = [];
const completedField = window.visitDuration.createDotField(el("completedDots"), selectCompletedVisit);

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

function renderClock() {
  const time = timestamp(minute);
  const seconds = String(Math.floor(simulatedSeconds) % 60).padStart(2, "0");
  el("clockTime").textContent = time.clock + ":" + seconds;
  el("clockDate").textContent = time.day + " " + time.date + " June";
  if (el("storyScene").open) renderStoryClock();
}

function duration(value) {
  const hours = Math.floor(value / 60);
  return (hours ? hours + " h " : "") + value % 60 + " min";
}

function setupFlow() {
  const hourlyTotals = Array(flowDayCount * 24).fill(0);
  visits.forEach(visit => hourlyTotals[Math.floor(visit.arrival / 60)]++);
  const scale = Math.max(1, ...hourlyTotals);
  const chart = el("flowChart");
  const graphic = document.createElement("div");
  const axis = document.createElement("div");
  const maximum = document.createElement("span");
  const minimum = document.createElement("span");
  axis.className = "flow-axis";
  maximum.textContent = number.format(scale);
  minimum.textContent = "0";
  axis.append(maximum, minimum);
  graphic.className = "flow-graphic";
  graphic.style.setProperty("--flow-days", flowDayCount);
  graphic.append(axis);
  chart.append(graphic);

  const cells = [];
  const daily = [];
  for (let day = 0; day < flowDayCount; day++) {
    const column = document.createElement("div");
    const bars = document.createElement("div");
    const caption = document.createElement("span");
    const time = timestamp(day * 1440);
    const date = time.day.slice(0, 3) + " " + time.date;
    column.className = "flow-day";
    bars.className = "flow-hours";
    caption.textContent = date;
    column.append(bars, caption);
    graphic.append(column);

    const row = document.createElement("tr");
    const dayLabel = document.createElement("th");
    const arrivals = document.createElement("td");
    dayLabel.scope = "row";
    dayLabel.textContent = date + " June";
    row.append(dayLabel, arrivals);
    el("flowDailyRows").append(row);
    daily.push(arrivals);

    for (let hour = 0; hour < 24; hour++) {
      const bin = document.createElement("span");
      const arrival = document.createElement("i");
      bin.className = "flow-hour";
      arrival.className = "flow-arrival";
      bin.append(arrival);
      bars.append(bin);
      cells.push({ bin, arrival });
    }
  }
  return { cells, daily, scale };
}

function renderFlow(arrived) {
  if (arrived === renderedArrivals) return;
  renderedArrivals = arrived;
  const arrivals = Array(flow.cells.length).fill(0);
  for (let index = 0; index < arrived; index++) {
    arrivals[Math.floor(visits[index].arrival / 60)]++;
  }
  const dailyArrivals = Array(flowDayCount).fill(0);
  flow.cells.forEach(({ bin, arrival }, hour) => {
    arrival.style.height = 100 * arrivals[hour] / flow.scale + "%";
    bin.title = timeLabel(hour * 60) + " · Arrivals so far " + number.format(arrivals[hour]);
    dailyArrivals[Math.floor(hour / 24)] += arrivals[hour];
  });
  flow.daily.forEach((cell, day) => {
    cell.textContent = number.format(dailyArrivals[day]);
  });
  el("flowTotals").textContent = number.format(arrived) + " arrivals so far · shared hourly scale: 0–" + number.format(flow.scale) + " visits";
}

function phase(visit, at) {
  if (at < visit.arrival) return -1;
  if (at < visit.registered) return 0;
  if (at < visit.treated) return 1;
  if (at < visit.departure) return 2;
  return 3;
}

function visitName(visit) {
  const glimpse = glimpses[visit.id];
  return glimpse ? glimpse.name + ", " + glimpse.age : stories[visit.id]?.name ?? "Visit " + visit.id;
}

function visitTimes(visit) {
  return [visit.arrival, visit.registered, visit.treated, visit.departure];
}

function storySceneTime(visit, index) {
  const times = [...visitTimes(visit), stories[visit.id]?.followUpMinute ?? (visit.departure + recentExitMinutes)];
  if (index === 0 || index === 3 || index === storyStages.length) return times[index];
  return Math.floor((times[index] + times[index + 1]) / 2);
}

function nextStoryScene() {
  for (let index = 0; index <= storyStages.length; index++) {
    if (storySceneTime(selected, index) > minute) return index;
  }
  return storyStages.length;
}

function elapsedBand(visit, at) {
  return window.visitDuration.bandForMinutes(Math.max(0, Math.min(at, visit.departure) - visit.arrival));
}

function selectVisit(visit, reveal = true) {
  pause();
  openingVisit = null;
  selected = visit;
  render();
  if (reveal) {
    const heading = el("visitTitle");
    heading.focus({ preventScroll: true });
    if (window.matchMedia("(max-width:720px)").matches) {
      heading.closest(".ward-person").scrollIntoView({ block: "start", behavior: "auto" });
    }
  }
}

function selectCompletedVisit(visit, reveal = true) {
  el("completedVisitNumber").value = visit.id;
  el("completedSelection").textContent = visitName(visit) + " · " + bandNames[visit.band];
  selectVisit(visit, reveal);
}

function renderCompletedPopulation(completed, animate = false) {
  if (completed.length !== completedPopulation.length) {
    completedPopulation = [...completed].sort((a,b) => a.band - b.band || a.departure - b.departure || a.id - b.id);
    completedField.set(completedPopulation, selected?.id ?? null, animate);
  } else {
    completedField.select(selected?.id ?? null);
  }
  const total = completed.length;
  el("exitCount").textContent = number.format(total);
  el("exitEmpty").hidden = total > 0;
  el("exitZone").hidden = total === 0;
  el("completedVisitNumber").disabled = total === 0;
  el("findCompletedVisit").disabled = total === 0;
  el("completedDotCaption").textContent = total
    ? number.format(total) + " of " + number.format(visits.length) + " visits completed. Each mark is a patient’s visit, grouped by final duration. Select any one to discover who is behind it."
    : "As people leave, their dots collect here. The view zooms out as the population grows.";
  if (selected && completed.some(visit => visit.id === selected.id)) {
    el("completedVisitNumber").value = selected.id;
    el("completedSelection").textContent = visitName(selected) + " · " + bandNames[selected.band];
  } else if (el("completedSelection").textContent && (!selected || selected.departure > minute)) {
    el("completedSelection").textContent = "";
  }
}

el("findCompletedVisit").onclick = () => {
  const id = Number(el("completedVisitNumber").value);
  const visit = completedPopulation.find(item => item.id === id);
  if (visit) selectCompletedVisit(visit);
  else el("completedSelection").textContent = "That visit has not yet completed at this point in the replay.";
};
el("completedVisitNumber").addEventListener("keydown", event => {
  if (event.key === "Enter") el("findCompletedVisit").click();
});

function figure(visit) {
  if (buttons.has(visit.id)) return buttons.get(visit.id);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ward-figure";
  button.setAttribute("aria-label", "Explore visit " + visit.id);
  button.title = "Visit " + visit.id;
  button.onclick = () => selectVisit(visit);
  buttons.set(visit.id, button);
  return button;
}

function renderStoryImage(id, image) {
  const picture = el(id);
  picture.hidden = !image;
  if (!image) return;
  const src = "story-images/" + image.file;
  if (picture.getAttribute("src") !== src) {
    picture.alt = image.alt;
    picture.setAttribute("src", src);
  }
}

function openStoryConclusion() {
  const story = selected && stories[selected.id];
  if (!story || minute < storySceneTime(selected, storyStages.length)) return;
  pause();
  const firstName = story.name.split(" ")[0];
  const patientStay = duration(selected.departure - selected.arrival);
  const total = publishedBands.reduce((sum, count) => sum + count, 0);
  el("storyConclusionTitle").textContent = "After leaving A&E · " + firstName;
  el("storyFollowUpTime").textContent = timeLabel(storySceneTime(selected, storyStages.length)) + " · outside A&E";
  el("storyFinalPassage").textContent = storyPassage;
  el("storyFinalPassage").hidden = !storyPassage;
  el("storyAfter").textContent = story.after;
  renderStoryImage("storyEndingImage", story.endingImage);
  el("storyPlacement").textContent = firstName + " spent " + patientStay + " in A&E in the story. " +
    "In the published figures, " + number.format(publishedBands[selected.band]) + " of " +
    number.format(total) + " visits that week fell in the same duration band.";
  el("storyPublishedBands").replaceChildren(...publishedBands.map((count, index) => {
    const row = document.createElement("tr");
    const label = document.createElement("th");
    const visitsCell = document.createElement("td");
    const share = document.createElement("td");
    label.scope = "row";
    label.textContent = bandNames[index];
    if (index === selected.band) {
      row.className = "story-current-band";
      label.textContent += " · " + firstName + "’s band";
    }
    visitsCell.textContent = number.format(count);
    share.textContent = percent.format(count / total);
    row.append(label, visitsCell, share);
    return row;
  }));
  el("storyConclusion").showModal();
}

function elapsedSecondsLabel(value) {
  const seconds = Math.max(0, Math.floor(value));
  const h = Math.floor(seconds/3600), m = Math.floor(seconds/60)%60, sec = seconds%60;
  return (h ? h + " h " : "") + (h || m ? m + " min " : "") + String(sec).padStart(2,"0") + " s";
}

function renderStoryClock() {
  if (!selected || !el("storyScene").open) return;
  const time = timestamp(minute);
  el("storyClockTime").textContent = time.clock + ":" + String(Math.floor(simulatedSeconds)%60).padStart(2,"0");
  el("storyClockDate").textContent = time.day + " " + time.date + " June";
  el("storyHospitalElapsed").textContent = elapsedSecondsLabel(Math.min(selected.departure*60,simulatedSeconds)-selected.arrival*60);
  el("storyCurrentStage").textContent = labels[Math.max(0,phase(selected,minute))];
  const rate = storyTransition?.rate ?? Number(el("storySpeed").value);
  el("storyClockMode").textContent = storyTransition
    ? (rate === 1 ? "Real time · 1×" : "Accelerated time · " + number.format(rate) + "×")
    : "Clock paused · " + (rate === 1 ? "real time selected" : number.format(rate) + "× selected");
  el("storyClockMode").dataset.accelerated = String(rate > 1);
  el("storyWaitComparison").textContent = "Since this account: " + elapsedSecondsLabel(storyWaitReal) +
    " of your time · " + elapsedSecondsLabel(simulatedSeconds-storyWaitStart) + " in the simulation";
  el("storyContinue").textContent = storyTransition ? "Pause clock" : storyWaitReal > 0 ? "Resume clock" : "Let time pass";
  el("storySkip").textContent = minute >= selected.departure ? "Skip to follow-up" : "Skip to next account";
}

function passageSummary(skipped = 0) {
  const elapsed = simulatedSeconds-storyWaitStart;
  return elapsed > 0 ? elapsedSecondsLabel(elapsed) + " passed in the simulation. You spent " +
    elapsedSecondsLabel(storyWaitReal) + " with the clock running." +
    (skipped > 0 ? " You skipped " + elapsedSecondsLabel(skipped) + "." : "") : "";
}

function openStoryScene(index, passage = "") {
  if (index === storyStages.length) {
    storyPassage = passage;
    if (el("storyScene").open) el("storyScene").close();
    openStoryConclusion();
    return;
  }
  const story = stories[selected?.id];
  if (!story) return;
  pause();
  storyAccount = index;
  storyWaitStart = simulatedSeconds;
  storyWaitReal = 0;
  storyPassage = passage;
  el("storySceneTitle").textContent = storyStages[index] + " · " + story.name.split(" ")[0];
  el("storyAccountTime").textContent = "Account at " + timeLabel(storySceneTime(selected,index)) +
    (minute > storySceneTime(selected,index) ? " · earlier in this visit" : "");
  el("storyScenes").textContent = story.scenes[index];
  renderStoryImage("storySceneImage", story.sceneImages?.[index]);
  el("storySpeed").value = "1";
  el("storyPassage").textContent = passage;
  el("storyPassage").hidden = !passage;
  if (!el("storyScene").open) el("storyScene").showModal();
  el("storyScene").scrollTop = 0;
  renderStoryClock();
  el("storySceneTitle").focus({preventScroll:true});
}

function renderStory(story, step) {
  el("visitStory").hidden = !story;
  if (!story) return;
  const next = el("storyNext");
  const finish = el("storyFinish");
  const atEnd = minute >= storySceneTime(selected, storyStages.length);
  const moveFocus = document.activeElement === (atEnd ? next : finish);
  next.hidden = atEnd;
  finish.hidden = !atEnd;
  if (moveFocus) (atEnd ? finish : next).focus({ preventScroll: true });
  next.textContent = step < 0 ? "Go to arrival" : "Open story and clock";
  for (const [index, link] of Array.from(el("storySceneLinks").children).entries()) {
    link.hidden = minute < storySceneTime(selected, index);
  }
  el("storyElapsed").hidden = !storyTransition;
  if (storyTransition) {
    const elapsed = minute - storyTransition.start;
    const total = storyTransition.target - storyTransition.start;
    el("storyElapsed").textContent = duration(elapsed) + " of " + duration(total) +
      " passed before the next scene";
  }
}

// A time-specific glimpse is revealed only once its moment has occurred.
// Keeping the timestamp makes it a recollection, not a claim about the current clock.
function glimpseAt(glimpse, at) {
  if (!glimpse) return "";
  if (!Number.isInteger(glimpse.at)) return glimpse.text;
  if (at < glimpse.at) return glimpse.beforeText || "";
  return timeLabel(glimpse.at) + "\n\n" + glimpse.text;
}

function renderVisit() {
  const story = selected && stories[selected.id];
  for (const choice of el("storyChoices").children) {
    choice.setAttribute("aria-pressed", Number(choice.dataset.visitId) === selected?.id);
  }
  el("visitDetails").hidden = !selected;
  el("visitPrompt").hidden = Boolean(selected);
  el("visitTitle").textContent = selected ? visitName(selected) : "Follow a visit";
  if (!selected) return;
  const step = phase(selected, minute);
  const leaving = story && step === 3 && minute < storySceneTime(selected, storyStages.length);
  el("visitStage").textContent = step < 0 ? "Has yet to arrive" : leaving ? storyStages[step] : labels[step];
  const durationBand = el("visitDurationBand");
  durationBand.hidden = step < 0;
  if (step >= 0) {
    const band = elapsedBand(selected, minute);
    durationBand.dataset.durationBand = String(band);
    durationBand.textContent = (step === 3 ? "Final duration: " : "Elapsed duration: ") + bandNames[band];
  }
  const glimpse = glimpses[selected.id];
  const glimpseText = el("visitGlimpse");
  glimpseText.hidden = !glimpse || step < 0;
  glimpseText.textContent = step < 0 ? "" : glimpseAt(glimpse, minute);
  renderStory(story, step);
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
  const times = visitTimes(selected);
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
    ? "All visits in the replay have ended. Every dot remains in the completed population."
    : "The statistics describe the same individual visits shown in the completed population above.";
  el("medianStay").textContent = total ? median(completed.map(visit => visit.departure - visit.arrival)) : "—";

  const bandCounts = [0, 0, 0, 0];
  completed.forEach(visit => bandCounts[visit.band]++);
  el("durationBands").replaceChildren(...bandCounts.map((count, index) => {
    const row = document.createElement("div");
    const label = document.createElement("span");
    const dot = document.createElement("i");
    const value = document.createElement("strong");
    const share = total ? count / total : 0;
    row.className = "result-band result-band-" + index;
    label.textContent = bandNames[index];
    dot.className = "duration-swatch";
    dot.dataset.durationBand = String(index);
    dot.setAttribute("aria-hidden", "true");
    value.textContent = number.format(count) + (total ? " · " + percent.format(share) : "");
    row.append(dot, label, value);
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

function render(animateDepartures = false) {
  const groups = [[], [], []];
  const completed = [];
  let arrived = 0;

  for (const visit of visits) {
    const step = phase(visit, minute);
    if (step < 0) break;
    arrived++;
    if (step === 3) {
      completed.push(visit);
      continue;
    }
    groups[step].push(visit);
  }

  const focused = document.activeElement;
  zoneIds.forEach((id, index) => {
    const zone = el(id + "Zone");
    const members = groups[index].map(visit => {
      const button = figure(visit);
      const band = elapsedBand(visit, minute);
      if (button.dataset.durationBand !== String(band)) {
        button.dataset.durationBand = String(band);
        const description = "Explore visit " + visit.id + " · " + bandNames[band];
        button.setAttribute("aria-label", description);
        button.title = description;
      }
      button.setAttribute("aria-pressed", selected?.id === visit.id);
      return button;
    });
    if (zone.children.length !== members.length || members.some((button, i) => zone.children[i] !== button)) {
      zone.replaceChildren(...members);
    }
    el(id + "Empty").hidden = members.length > 0;
    el(id + "Count").textContent = number.format(members.length);
  });
  if (focused?.classList.contains("ward-figure") && focused.isConnected && focused !== document.activeElement) {
    focused.focus({ preventScroll: true });
  }

  renderClock();
  el("wardSlider").value = minute;
  el("wardSlider").setAttribute("aria-valuetext", timeLabel(minute));
  el("visitsSoFar").textContent = number.format(arrived);
  el("visitsDeparted").textContent = number.format(completed.length);
  el("visitsActive").textContent = number.format(arrived - completed.length);
  el("cohortStatus").textContent = minute >= lastDeparture ? "All visits in this replay have ended." :
    minute >= weekMinutes ? "Final departures from the week of 1–7 June." : "";
  renderVisit();
  renderCompletedPopulation(completed, animateDepartures);
  renderResults(completed);
  renderFlow(arrived);
}

function pause() {
  clearInterval(timer);
  timer = null;
  storyTransition = null;
  el("wardPlay").textContent = "Play";
  if (el("storyScene").open) renderStoryClock();
}

function advance(now) {
  const elapsedSeconds = Math.max(0, (now - lastTick) / 1000);
  lastTick = now;
  const end = storyTransition?.target ?? lastDeparture;
  const rate = storyTransition?.rate ?? speed;
  if (storyTransition) storyWaitReal += Math.min(elapsedSeconds, Math.max(0,(end*60-simulatedSeconds)/rate));
  simulatedSeconds = Math.min(end * 60, simulatedSeconds + elapsedSeconds * rate);
  const nextMinute = Math.floor(simulatedSeconds / 60);
  const finishedScene = nextMinute === end ? storyTransition?.scene : undefined;
  const passage = finishedScene !== undefined ? passageSummary() : "";
  if (nextMinute === end) pause();
  if (nextMinute !== minute) {
    minute = nextMinute;
    render(true);
  } else {
    renderClock();
  }
  if (finishedScene !== undefined) openStoryScene(finishedScene, passage);
}

function seek(nextMinute) {
  minute = nextMinute;
  simulatedSeconds = minute * 60;
  render();
}

storyStages.forEach((stage, index) => {
  const link = document.createElement("button");
  link.type = "button";
  link.setAttribute("aria-haspopup", "dialog");
  link.textContent = stage;
  link.onclick = () => {
    openStoryScene(index);
    renderVisit();
  };
  el("storySceneLinks").append(link);
});

const featuredDescriptions = {49:"A fall threatens the independence she values.",850:"An injury threatens her son’s birthday plans.",320:"A working day takes an unexpected turn."};
for (const id of [49,850,320]) {
  const visit = visits.find(v => v.id === id);
  const story = stories[id];
  if (!story || !visit) continue;
  const choice = document.createElement("button");
  choice.type = "button";
  choice.setAttribute("aria-haspopup", "dialog");
  choice.dataset.visitId = visit.id;
  const portrait = document.createElement("img");
  portrait.src = "story-images/" + story.openingImage.file;
  portrait.alt = "";
  portrait.width = 959;
  portrait.height = 540;
  portrait.loading = "lazy";
  const name = document.createElement("span");
  name.className = "story-choice-name";
  name.textContent = "Meet " + story.name.split(" ")[0];
  const description = document.createElement("span");
  description.className = "story-choice-description";
  description.textContent = featuredDescriptions[id];
  choice.append(portrait, name, description);
  choice.onclick = () => {
    pause();
    storyPassage = "";
    openingVisit = visit;
    el("storyOpeningTitle").textContent = story.name;
    el("storyOpeningText").textContent = story.before;
    renderStoryImage("storyOpeningImage", story.openingImage);
    renderVisit();
    el("storyOpening").showModal();
  };
  el("storyChoices").append(choice);
}

el("storyBegin").onclick = () => {
  if (!openingVisit || !el("storyOpening").open) return;
  selected = openingVisit;
  openingVisit = null;
  el("storyOpening").close();
  seek(selected.arrival);
  openStoryScene(0);
};

el("storyOpening").addEventListener("close", () => {
  if (!el("storyOpening").open) openingVisit = null;
});
el("storyFinish").onclick = () => { storyPassage = ""; openStoryConclusion(); };

// No implicit fast-forward. The reader chooses the clock rate.
function playStoryScene() {
  if (!selected || !el("storyScene").open) return;
  const scene = nextStoryScene();
  const target = storySceneTime(selected, scene);
  if (target <= minute) { openStoryScene(scene); return; }
  const rate = Number(el("storySpeed").value);
  storyTransition = { start: minute, target, scene, rate };
  startPlayback();
  renderStoryClock();
}

el("storyContinue").onclick = () => {
  if (storyTransition) {
    advance(performance.now());
    if (storyTransition) pause();
    renderStoryClock();
  } else {
    playStoryScene();
  }
};

el("storySpeed").onchange = () => {
  if (storyTransition) {
    const current = storyTransition;
    advance(performance.now());
    if (storyTransition === current) storyTransition.rate = Number(el("storySpeed").value);
  }
  renderStoryClock();
};

el("storySkip").onclick = () => {
  if (!selected) return;
  if (storyTransition) {
    const current = storyTransition;
    advance(performance.now());
    if (storyTransition !== current) return;
  }
  const scene = nextStoryScene();
  const target = storySceneTime(selected,scene);
  const skipped = Math.max(0,target*60-simulatedSeconds);
  pause();
  seek(target);
  openStoryScene(scene,passageSummary(skipped));
};

el("storyScene").addEventListener("close", () => {
  if (!el("storyScene").open && storyTransition) {
    pause();
    renderVisit();
  }
});

el("storyNext").onclick = () => {
  if (!selected || !stories[selected.id]) return;
  if (minute < selected.arrival) seek(selected.arrival);
  let index = 0;
  for (let i=0;i<storyStages.length;i++) if (storySceneTime(selected,i)<=minute) index=i;
  openStoryScene(index);
};

el("wardSlider").max = lastDeparture;
el("wardSlider").oninput = () => {
  pause();
  seek(Number(el("wardSlider").value));
};

el("wardRestart").onclick = () => {
  pause();
  selected = null;
  openingVisit = null;
  seek(0);
};

el("wardSpeed").onchange = () => {
  if (timer !== null) advance(performance.now());
  speed = Number(el("wardSpeed").value);
};

function startPlayback() {
  lastTick = performance.now();
  el("wardPlay").textContent = "Pause";
  timer = setInterval(() => advance(performance.now()), 100);
}

el("wardPlay").onclick = () => {
  if (timer !== null) {
    advance(performance.now());
    pause();
    renderVisit();
    return;
  }
  if (minute >= lastDeparture) {
    selected = null;
    seek(0);
  }
  speed = Number(el("wardSpeed").value);
  startPlayback();
};

const flow = setupFlow();
render();

const requestedPerson = new URLSearchParams(window.location.search).get("person");
if (requestedPerson && /^\d+$/.test(requestedPerson)) {
  const choice = Array.from(el("storyChoices").children).find(
    button => button.dataset.visitId === requestedPerson
  );
  if (choice) {
    if (document.body?.classList.contains("unified-article")) el("storiesTitle").scrollIntoView({block:"start"});
    choice.click();
  }
}
