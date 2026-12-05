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
let selected = sites.findIndex(site => site.name === "University Hospital Crosshouse");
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

const seatCount = 20;
const seats = Array.from({ length: seatCount }, () => {
  const seat = document.createElement("div");
  seat.className = "seat";
  seat.innerHTML = '<div class="chair"></div><div class="person"><div class="head"><i class="hair"></i><i class="glasses"></i></div><div class="body"></div><div class="legs"></div></div>';
  el("seats").append(seat);
  return seat;
});

function share(data) {
  return data && data[0] > 0 && data[1] !== null ? data[1] / data[0] : null;
}

function percentage(value) {
  const percent = value * 100;
  return percent > 0 && percent < .05 ? "<0.1%" : decimal.format(percent) + "%";
}

function markerColor(value) {
  if (value === null) return "#aab8b6";
  if (value < .125) return "#78d7bf";
  if (value < .25) return "#e5ca90";
  if (value < .375) return "#ef8b59";
  return "#ed6552";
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

function randomSequence(seed) {
  let state = 2166136261;
  for (const character of seed) {
    state = Math.imul(state ^ character.charCodeAt(0), 16777619);
  }

  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function shuffle(items, random) {
  for (let index = items.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [items[index], items[swap]] = [items[swap], items[index]];
  }
  return items;
}

function sampleProfiles(profiles, random) {
  if (!profiles?.length) return Array(seatCount).fill([]);
  const total = profiles.reduce((sum, [, , count]) => sum + count, 0);
  const offset = random();
  let index = 0;
  let cumulative = profiles[index][2];
  const sample = Array.from({ length: seatCount }, (_, figure) => {
    const point = (figure + offset) * total / seatCount;
    while (point >= cumulative && index + 1 < profiles.length) {
      index++;
      cumulative += profiles[index][2];
    }
    return profiles[index];
  });
  return shuffle(sample, random);
}

function styleCharacter(person, profile, random) {
  const [age, sex] = profile;
  const ageClass = { "Under 18": "young", "18-24": "young-adult", "25-39": "adult",
    "40-64": "middle-age", "65-74": "older", "75 plus": "oldest" };
  const ages = Object.keys(ageClass);
  const group = ageClass[age ?? ages[Math.floor(random() * ages.length)]];
  const older = group === "older" || group === "oldest";
  const roll = random();
  const longHairChance = sex === "Female" ? .55 : sex === "Male" ? .2 : .35;
  const hair = roll < longHairChance ? "long-hair" : roll < .88 ? "short-hair" : "cropped-hair";
  const glasses = random() < (older ? .48 : .23) ? " glasses-on" : "";
  person.className = "person " + group + " " + hair + glasses;
  const skin = ["#a66f55", "#d09a77", "#805343", "#bb8766", "#ebbb9b", "#604235"];
  const darkHair = ["#272725", "#483327", "#72523c", "#a07246", "#402a28"];
  const greyHair = ["#b2aca1", "#8f8b84", "#c9c3b6"];
  const hairPalette = older && random() < .8 ? greyHair : darkHair;
  person.style.setProperty("--skin", skin[Math.floor(random() * skin.length)]);
  person.style.setProperty("--hair", hairPalette[Math.floor(random() * hairPalette.length)]);
}

function renderSeats(episode, row, value, site, profiles) {
  const distribution = episode ?? (value === null ? null : {
    total: row[0],
    bands: [{ ...withinFour, count: row[0] - row[1] }, { ...overFour, count: row[1] }],
  });
  const bands = distribution?.bands ?? [];
  const total = distribution?.total ?? 0;
  const allocation = bands.map(({ count }, index) => {
    const quota = count * seatCount;
    return { index, seats: Math.floor(quota / total), remainder: quota % total };
  });

  if (distribution) {
    const unassigned = seatCount - allocation.reduce((sum, band) => sum + band.seats, 0);
    const ranked = [...allocation].sort((a, b) => b.remainder - a.remainder || b.index - a.index);
    ranked.slice(0, unassigned).forEach(band => band.seats++);
  }

  const seed = [site.name, site.board, site.kind].join("|");
  const seatStyles = shuffle(allocation.flatMap(({ index, seats }) => Array(seats).fill(bands[index].style)),
                             randomSequence(seed + "|wait"));

  const characters = randomSequence(seed + "|characters");
  const sample = sampleProfiles(profiles, characters);
  seats.forEach((seat, index) => {
    seat.className = "seat " + (seatStyles[index] ?? "neutral");
    const person = seat.querySelector(".person");
    person.hidden = !distribution;
    if (distribution) styleCharacter(person, sample[index], randomSequence(seed + "|face|" + index));
  });

  el("seatLegend").replaceChildren(...bands.map(({ style, label, count }) => {
    const item = document.createElement("li");
    const swatch = document.createElement("i");
    const amount = document.createElement("strong");
    swatch.className = "swatch " + style;
    swatch.setAttribute("aria-hidden", "true");
    amount.textContent = percentage(count / total);
    item.append(swatch, label, amount);
    return item;
  }));

  el("seatCaption").textContent = !distribution ? "Waiting-time shares unavailable for this month." :
    (episode ? "Figures show the mix across " + format.format(total) + " visits with detailed reporting." :
      "Figures show the four-hour split. Longer time bands are unavailable.") +
    " Shares are rounded to fit 20 figures.";
  el("demographicCaption").textContent = !distribution ? "" : profiles?.length
    ? "Age and sex reflect the health board’s mix for this department type. Jumper colour is assigned independently."
    : "Illustrative figures. Age and sex data are unavailable for this board, department type and month.";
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
  el("roomDate").textContent = label.toUpperCase();
  el("roomShare").textContent = value === null ? "SHARE UNAVAILABLE" : percentage(value) + " OVER 4 HOURS";
  el("roomTotal").textContent = total.toUpperCase();
  const distribution = episodeDistribution(row);
  const profiles = row ? demographics[site.board]?.[site.kind]?.[month] : undefined;
  renderSeats(distribution, row, value, site, profiles);
  renderRoomMetrics(profiles, distribution);
  renderDistribution(distribution);
}

range.max = months.length - 1;
range.oninput = () => {
  monthIndex = Number(range.value);
  render();
};
el("filter").onchange = render;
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
