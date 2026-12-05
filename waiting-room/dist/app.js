"use strict";
const nationalStatus = document.getElementById("nationalStatus");
const nationalExplorer = document.getElementById("nationalExplorer");
function nationalUnavailable() {
  if (nationalExplorer) nationalExplorer.hidden = true;
  if (nationalStatus) {
    nationalStatus.hidden = false;
    nationalStatus.textContent = "The national data bundle is not available yet. You can still read the study, explore the Glasgow simulation, or visit the Public Health Scotland source linked below.";
  }
}
if (!window.aeData?.months?.length || !window.aeData?.sites?.length) {
  nationalUnavailable();
} else {
  try {
const { months, sites, polygons, demographics } = window.aeData;
const el = id => document.getElementById(id);
const format = new Intl.NumberFormat("en-GB");
const decimal = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });
const dateFormat = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const svg = "http://www.w3.org/2000/svg";
const range = el("month");
const selectors = [el("hospital"), el("roomHospital")];
let monthIndex = months.length - 1;
let selected = sites.findIndex(site => site.name === "Glasgow Royal Infirmary" && site.data[months[monthIndex]]);
if (selected < 0) selected = sites.findIndex(site => site.data[months[monthIndex]]);
if (selected < 0) selected = 0;
let view = "room";

function dateLabel(month) {
  return dateFormat.format(new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(4)) - 1)));
}

function point([longitude, latitude]) {
  return [75 + (longitude + 8.7) * 52, 510 - (latitude - 54.55) * 77];
}

const boundary = document.createElementNS(svg, "path");
boundary.setAttribute("d", polygons.map(ring => "M" + ring.map(coordinate =>
  point(coordinate).map(value => value.toFixed(1)).join(",")).join("L") + "Z").join(""));
el("land").append(boundary);

const monthlyField = window.visitDuration.createDotField(el("seats"));
const sitePeaks = new Map(sites.map(site => [site, Math.max(0, ...Object.values(site.data).map(row => Number.isSafeInteger(row[0]) && row[0] > 0 ? row[0] : 0))]));
const nationalPeak = Math.max(1, ...sitePeaks.values());

function share(data) {
  return data && data[0] > 0 && data[1] !== null ? data[1] / data[0] : null;
}

function percentage(value) {
  const percent = value * 100;
  return percent > 0 && percent < .05 ? "<0.1%" : decimal.format(percent) + "%";
}

function markerColor(value) {
  if (value === null) return "#aab8b6";
  if (value < .125) return "#90b5a7";
  if (value < .25) return "#c5b77d";
  if (value < .375) return "#c48667";
  return "#9e4e3e";
}

function setView(next, focus = true) {
  view = next;
  el("mapView").hidden = view !== "map";
  el("roomView").hidden = view !== "room";
  el("mapTab").setAttribute("aria-pressed", view === "map");
  el("roomTab").setAttribute("aria-pressed", view === "room");
  if (focus) el(view === "map" ? "mapTab" : "roomTab").focus();
}

function choose(id, restoreMarker = false) {
  selected = id;
  render();
  if (restoreMarker) document.querySelector('.marker[data-id="' + id + '"]')?.focus();
}

function renderMap(active) {
  const markers = el("markers");
  const focused = document.activeElement?.dataset.id;
  const ordered = [...active].sort((a, b) => Number(a.id === selected) - Number(b.id === selected));
  markers.replaceChildren(...ordered.map(({ id, site, value }) => {
    if (!site.point) return null;
    const circle = document.createElementNS(svg, "circle");
    const [x, y] = point(site.point);
    const label = site.name + ", " + (value === null ? "share unavailable" : percentage(value) + " over 4 hours");
    circle.setAttribute("cx", x);
    circle.setAttribute("cy", y);
    circle.setAttribute("r", id === selected ? 7 : 5);
    circle.setAttribute("fill", markerColor(value));
    circle.setAttribute("class", id === selected ? "marker active" : "marker");
    circle.setAttribute("tabindex", "0");
    circle.setAttribute("role", "button");
    circle.setAttribute("aria-label", label);
    circle.setAttribute("aria-pressed", id === selected);
    circle.dataset.id = id;
    const title = document.createElementNS(svg, "title");
    title.textContent = label;
    circle.append(title);
    circle.onclick = () => choose(id, true);
    circle.onkeydown = event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        choose(id, true);
      }
    };
    return circle;
  }).filter(Boolean));
  if (focused !== undefined) markers.querySelector('[data-id="' + focused + '"]')?.focus();
  const count = active.filter(({ site }) => site.point).length;
  el("mapped").textContent = count + " sites on map";
  el("ranking").replaceChildren(...active.filter(entry => entry.value !== null)
    .sort((a, b) => b.value - a.value).slice(0, 5).map(({ id, site, value }) => {
      const button = document.createElement("button");
      const name = document.createElement("span");
      const number = document.createElement("b");
      button.className = "rank";
      name.textContent = site.name;
      number.textContent = percentage(value);
      button.append(name, number);
      button.onclick = () => {
        choose(id);
        el("enter").focus();
      };
      return button;
    }));
}

const withinFour = { style: "quick", label: "4 hours or less" };
const overFour = { style: "slow", label: "Over 4 hours" };
const detailedBands = [
  withinFour,
  { style: "slow", label: "Over 4 to 8 hours" },
  { style: "very-slow", label: "Over 8 to 12 hours" },
  { style: "longest", label: "Over 12 hours" },
];

function episodeDistribution(row) {
  const [total, over4, over8, over12] = row?.slice(2) ?? [];
  if (!(total > 0 && over12 != null && over8 != null && over4 != null &&
    total >= over4 && over4 >= over8 && over8 >= over12 && over12 >= 0)) return null;
  const counts = [total - over4, over4 - over8, over8 - over12, over12];
  return { total, bands: detailedBands.map((band, index) => ({ ...band, count: counts[index] })) };
}

function renderSeats(episode, row, value, site, profiles) {
  const total = Number.isSafeInteger(row?.[0]) && row[0] > 0 ? row[0] : 0;
  // Do not imply the detailed duration bands cover the entire month if
  // episode-level reporting has a different denominator.
  const distribution = episode && episode.total === total ? episode :
    total && value !== null ? {
      total,
      bands: [{ ...withinFour, count: total - row[1] }, { ...overFour, count: row[1] }]
    } : null;
  const bands = distribution?.bands ?? (total ? [{ style: "unknown", label: "Duration unavailable", count: total }] : []);
  const counts = [0, 0, 0, 0, 0];
  bands.forEach(({ style, count }, index) => { counts[style === "unknown" ? 4 : index] = count; });
  const commonScale = el("dotScale").value === "common";
  const referenceCount = commonScale ? nationalPeak : Math.max(1, sitePeaks.get(site));
  monthlyField.set(window.visitDuration.fromCounts(counts), null, false, referenceCount);
  el("seats").hidden = total === 0;
  el("dotScaleNote").textContent = commonScale
    ? "Common scale: dot size and spacing are identical for every hospital and month."
    : "Hospital scale: dot size and spacing are fixed across its monthly history. Larger dots may be used at smaller hospitals.";

  el("seats").setAttribute("aria-label", total ? format.format(total) + " individual attendances. " +
    bands.map(band => band.label + ": " + format.format(band.count)).join(". ") : "No reported attendances for this month");
  el("seatLegend").replaceChildren(...bands.map(({ style, label, count }, index) => {
    const item = document.createElement("li");
    const swatch = document.createElement("i");
    const amount = document.createElement("strong");
    swatch.className = "swatch " + style;
    swatch.dataset.durationBand = String(style === "unknown" ? 4 : index);
    swatch.setAttribute("aria-hidden", "true");
    amount.textContent = format.format(count) + " · " + percentage(count / total);
    item.append(swatch, label, amount);
    return item;
  }));
  el("seatCaption").textContent = !total ? "No recorded attendances for this month." :
    format.format(total) + " dots, one for every recorded attendance. " +
    (!distribution ? "Duration data are unavailable, so the dots are grey." :
      distribution === episode ? "The colours show the reported total duration bands." :
      "Only the four-hour split is shown; detailed bands do not cover all attendances.") +
    (commonScale ? " Compare the occupied area directly across hospitals and months." : " Compare the occupied area across months at this hospital; use the common scale to compare hospitals.");
  el("demographicCaption").textContent = !total ? "" : profiles?.length
    ? "Demographic estimates describe attendances for the health board and department type, not individual dots or patient records."
    : "Age and sex data are unavailable for this board, department type and month.";
}

function renderTrend(site, label) {
  const chart = el("siteTrend");
  const caption = el("trendCaption");
  const points = months.map(month => share(site.data[month]));
  const x = index => 39 + index / Math.max(1, months.length - 1) * 427;
  const y = value => 141 - value * 126;
  const make = (tag, attrs, text) => {
    const node = document.createElementNS(svg, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text !== undefined) node.textContent = text;
    return node;
  };
  chart.replaceChildren();
  [0, .25, .5, .75, 1].forEach(value => {
    chart.append(make("line", { x1: 39, x2: 466, y1: y(value), y2: y(value), class: "trend-grid" }),
      make("text", { x: 34, y: y(value) + 4, "text-anchor": "end", class: "trend-tick" }, Math.round(value * 100) + "%"));
  });
  [0, Math.floor((months.length - 1) / 2), months.length - 1].forEach((index, position) => {
    chart.append(make("text", { x: x(index), y: 161, "text-anchor": ["start", "middle", "end"][position], class: "trend-tick" },
      String(months[index]).slice(0, 4)));
  });
  let path = "", previous = false;
  points.forEach((value, index) => {
    if (value === null || !Number.isFinite(value)) { previous = false; return; }
    path += (previous ? "L" : "M") + x(index).toFixed(2) + "," + y(value).toFixed(2);
    previous = true;
  });
  if (path) chart.append(make("path", { d: path, class: "trend-line" }));
  const current = points[monthIndex];
  chart.append(make("line", { x1: x(monthIndex), x2: x(monthIndex), y1: 15, y2: 141, class: "trend-cursor" }));
  if (current !== null && Number.isFinite(current)) {
    chart.append(make("circle", { cx: x(monthIndex), cy: y(current), r: 4, class: "trend-point" }));
  }
  const available = points.filter(value => value !== null && Number.isFinite(value)).length;
  caption.textContent = label + ": " + (current === null || !Number.isFinite(current) ? "no reported share." : percentage(current) + " lasted over four hours.") +
    " Missing months are left blank. Source: Public Health Scotland.";
  if (!available) caption.textContent = "No valid monthly shares are available for this site.";
  chart.setAttribute("aria-label", site.name + ". Monthly share of visits over four hours. " + caption.textContent);
}

const ageMidpoints = { "Under 18": 8.5, "18-24": 21, "25-39": 32,
  "40-64": 52, "65-74": 69.5, "75 plus": 82 };
const timeMidpoints = [2, 6, 10, 14];

function renderRoomMetrics(profiles, distribution) {
  let knownCount = 0;
  let femaleCount = 0;
  let ageSum = 0;
  for (const [age, sex, count] of profiles ?? []) {
    knownCount += count;
    femaleCount += sex === "Female" ? count : 0;
    ageSum += ageMidpoints[age] * count;
  }

  el("averageAge").textContent = knownCount && Number.isFinite(ageSum)
    ? decimal.format(ageSum / knownCount) + " years" : "Unavailable";
  el("femaleShare").textContent = knownCount ? percentage(femaleCount / knownCount) : "Unavailable";

  if (!distribution) {
    el("averageTime").textContent = "Unavailable";
    return;
  }

  const { bands, total } = distribution;
  const weightedHours = bands.reduce((sum, band, index) => sum + band.count * timeMidpoints[index], 0);
  const minutes = Math.round(60 * weightedHours / total);
  el("averageTime").textContent = Math.floor(minutes / 60) + " h " + (minutes % 60) + " min";
}

function renderDistribution(distribution) {
  const element = el("distribution");
  element.replaceChildren();
  const note = document.createElement("p");
  if (!distribution) {
    note.textContent = "The full set of waiting-time bands is unavailable for this site and month.";
    element.append(note);
    return;
  }

  const { total, bands } = distribution;
  bands.forEach(({ style, label: name, count }) => {
    const band = document.createElement("div");
    const label = document.createElement("span");
    const track = document.createElement("span");
    const fill = document.createElement("b");
    const amount = document.createElement("span");
    band.className = "band " + style;
    label.textContent = name;
    fill.style.display = "block";
    fill.style.width = (count / total * 100) + "%";
    amount.textContent = format.format(count);
    amount.title = percentage(count / total) + " of detailed attendances";
    track.append(fill);
    band.append(label, track, amount);
    element.append(band);
  });
  note.textContent = "Based on " + format.format(total) + " attendances with episode-level reporting.";
  element.append(note);
}

function render() {
  const month = months[monthIndex];
  const label = dateLabel(month);
  const filter = el("filter").value;
  const eligible = sites.map((site, id) => ({ site, id }))
    .filter(({ site }) => filter === "all" || filter === site.kind);
  const active = eligible.filter(({ site }) => site.data[month])
    .map(entry => ({ ...entry, value: share(entry.site.data[month]) }));
  if (!eligible.some(({ id }) => id === selected)) selected = (active[0] ?? eligible[0]).id;
  range.value = monthIndex;
  range.setAttribute("aria-valuetext", label);
  el("date").textContent = label;
  selectors.forEach(select => {
    if (select.dataset.filter !== filter) {
      select.replaceChildren(...eligible.map(({ site, id }) => new Option(site.name, id)));
      select.dataset.filter = filter;
    }
    select.value = selected;
  });
  renderMap(active);

  const site = sites[selected];
  const row = site.data[month];
  const value = share(row);
  const total = row ? format.format(row[0]) + " A&E attendances" : "No site return for this month";
  const summary = el("summary");
  const board = document.createElement("div");
  board.className = "eyebrow";
  board.textContent = site.board;
  const heading = document.createElement("h2");
  heading.textContent = site.name;
  const stat = document.createElement("strong");
  stat.textContent = value === null ? "—" : percentage(value);
  const measure = document.createElement("p");
  measure.textContent = value === null ? "Over-four-hour share unavailable" : "of visits lasted over 4 hours";
  const volume = document.createElement("p");
  volume.textContent = total;
  summary.replaceChildren(board, heading, stat, measure, volume);

  el("board").textContent = site.board + " · " + site.postcode;
  el("roomName").textContent = site.name;
  el("roomDate").textContent = label;
  el("roomShare").textContent = value === null ? "Share unavailable" : percentage(value) + " over four hours";
  el("roomTotal").textContent = total;
  const distribution = episodeDistribution(row);
  const profiles = row ? demographics[site.board]?.[site.kind]?.[month] : undefined;
  renderSeats(distribution, row, value, site, profiles);
  renderTrend(site, label);
  renderRoomMetrics(profiles, distribution);
  renderDistribution(distribution);
}

range.max = months.length - 1;
range.oninput = () => {
  monthIndex = Number(range.value);
  render();
};
el("filter").onchange = render;
el("dotScale").onchange = render;
selectors.forEach(select => select.onchange = () => choose(Number(select.value)));
el("mapTab").onclick = () => setView("map");
el("roomTab").onclick = el("enter").onclick = () => setView("room");
render();
    if (nationalExplorer) nationalExplorer.hidden = false;
    if (nationalStatus) nationalStatus.hidden = true;
  } catch (error) {
    console.error("National explorer initialisation failed", error);
    nationalUnavailable();
  }
}
