// Faculty Overview (faculty-overview.html, linked from About this Resource): load a section's score export to see its
// course so far, paired with the course's structure from the semester's catalogue (js/course-catalog.js): its grading
// model, every assignment (those not graded yet too) and its Course Outcomes with their weights. The model's
// categories are listed (each CO with what it is and its LOs; their percentages are edited only once Edit is pressed,
// but the AT model's, which the catalogue doesn't have, are asked for, and nothing is drawn until they're all in),
// beside the model's diagram filled with a typical student's scores (see typicalCourse), with the present grade and
// its letter, and buttons to melt the bins into their averages, close them up into the grade, or play the semester.
// The export is read in this browser, here, and only its structure and summaries (shares, averages, medians) are
// kept, in this page's memory: nothing is sent anywhere or saved (no storage, cookies or URL), and reloading the page
// forgets it. The page's Content-Security-Policy lets it fetch only from this site (the catalogue), and send nothing
// elsewhere, should a script ever try.

import { readCourse, CourseFileError } from "./course-csv.js";
import { drawCourseTimeline, sessionName } from "./course-timeline.js";
import { createChart } from "./chart.js";
import { TRY, assessmentTypeFrame, coFrame } from "./scenes.js";
import { assessmentTypeModel, coModel, format, percent } from "./grading.js";
import { mellowFill, softFill } from "./palette.js";
import { originsOf, contributions } from "./variants.js";
import { drawOriginKey, showTip } from "./origin-key.js";
import { drawOutcomeNetwork } from "./outcome-network.js";
import { KINDS, outcomeKind, outcomeCourse, shortOutcome } from "./outcomes.js";
import { loadCatalog, matchCourses, structureOf } from "./course-catalog.js";

// The in-class categories of the Assessment Type Model, with short names for under the bins. Classroom Scores isn't a
// category of its own: it groups all of them, the in-class scores (pre-class work, polls, verbal contributions and
// breakouts).
const CLASSROOM = "Classroom Scores";
const IN_CLASS = [
  { name: "Pre-Class Work", short: "Pre-Class", group: CLASSROOM },
  { name: "Poll Responses & Makeup Work", short: "Polls", group: CLASSROOM },
  { name: "Verbal Contributions", short: "Verbal", group: CLASSROOM },
  { name: "Breakouts", short: "Breakouts", group: CLASSROOM },
];
// Which in-class category a class's score goes in, by the assessment type scored most in it
// (Verbal Contributions otherwise: "general" and "video" among them).
const CLASS_TYPES = { poll: "Poll Responses & Makeup Work", preclass_assignment: "Pre-Class Work" };
const OTHER_CLASS_TYPE = "Verbal Contributions";
const MAX_OUTCOMES = 8;
const LETTERS = "data/letter-grades.json"; // course score (lower bound) → letter grade

const section = document.querySelector(".faculty");
const $ = (selector) => section.querySelector(selector);
const dropZone = $(".faculty__drop");
const fileInput = $(".faculty__file");
const status = $(".faculty__status");
const view = $(".faculty__course");
const weightList = $(".faculty__weight-list");
const total = $(".faculty__total");
const addOutcome = $(".faculty__add-co");
const outcomeRows = $(".faculty__outcomes tbody");
const table = $(".faculty__table");
const network = $(".faculty__network");
const structurePicker = $(".faculty__structure");
const structureSelect = $(".faculty__structure-select");
let net = null; // the network, while it's shown
// The diagram: Simulate a Class's bins, a little shorter. Its bins' walls start where Simulate a Class's do, and their
// floor sits as far above the bottom (SPAN: where they run, for the key beside them).
const VIEW = { w: TRY.view.w, h: 440 };
const AREA = { ...TRY.area, bottom: VIEW.h };
const SPAN = { top: TRY.span.top, base: TRY.span.base - (TRY.area.bottom - AREA.bottom) };
const chart = createChart($(".faculty__diagram"), VIEW);
const editButton = $(".faculty__edit");
const sharesBar = $(".faculty__shares [data-bar=categories]");
const loBar = $(".faculty__lo-bar");
const barLabels = $(".faculty__bar-labels");
const askText = $(".faculty__ask");
const waitingText = $(".faculty__waiting");
const figureRow = $(".faculty__figure-row");
const present = $(".faculty__present");
const playButtons = $(".faculty__play");
const diagramSvg = $(".faculty__diagram");
const keySvg = $(".faculty__key .origin-key");
const keyTip = $(".key-tip");
let shownCourse = null; // the typical student's course the diagram shows (part of it, while the semester plays)
// What is pointed at: { score } (an id), { origin } (its place in originsOf, in the key), { lo } (in the LO/HC bar) or
// { cat } (a category, in the bar beneath the bins), or nothing.
let lit = null;
const gradeText = $(".faculty__present-grade");
const letterText = $(".faculty__letter");
let letters = [];
fetch(LETTERS).then((r) => (r.ok ? r.json() : [])).then((rows) => {
  letters = rows;
  if (course && !view.hidden) drawDiagram();
}).catch(() => {});

let read = null; // the course as read from the export
let structure = null; // its structure from the catalogue (js/course-catalog.js), if it's there
let course = null; // the two together: the export's course, with the catalogue's assignments
let categories = []; // the model's categories: { id, name, short, full?, los?, percent (null: not entered yet), editable? }
const typePercents = new Map(); // the AT model's percentages, as entered, by category id
let editing = false; // the categories' percentages (and the COs' names) can be changed
let student = "median"; // whose scores the diagram shows: the "median" or the "average" student's
let stage = "fill"; // the diagram: "fill", "melt" (each category's average) or "final" (the grade)
let unfolding = []; // the semester playing: its timers

const model = () => section.querySelector("input[name=faculty-model]:checked")?.value ?? null;
const normal = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
const sameTitle = (a, b) => a.toLowerCase().replace(/\s+/g, " ").trim() === b.toLowerCase().replace(/\s+/g, " ").trim();
const outcomeKey = (name) => name.replace(/^#/, "").toLowerCase();
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

function say(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("is-error", isError);
}

/**
 * A category per in-class type, then one per assignment. Their percentages aren't in the catalogue: they're null until
 * the professor enters them (kept in typePercents, should the model be switched and back).
 */
function typeCategories() {
  return [
    ...IN_CLASS.map((c) => ({ id: `type-${normal(c.name)}`, name: c.name, short: c.short, group: c.group })),
    ...course.sessions.filter((s) => s.kind === "assignment").map((s) => ({ id: `a-${s.short}`, name: `${s.short}: ${s.title}`, short: s.short })),
  ].map((c) => ({ ...c, percent: typePercents.get(c.id) ?? null }));
}

/** Whether a category still has no percentage (the AT model's, until they're all entered). */
const missingPercents = () => categories.some((c) => c.percent === null);

/** The catalogue's COs with their weights, if it has them; otherwise its COs (or two to name) shared out evenly. */
function coCategories() {
  const cos = (structure?.outcomes ?? []).filter((o) => o.weight > 0 || o.los.length);
  const list = cos.map((o) => ({ id: `co-${o.id}`, name: o.short, short: o.short, full: o.name === "Other" ? undefined : o.name, los: o.los, percent: o.weight ?? 0, editable: true }));
  if (list.some((c) => c.percent > 0)) return list;
  return evenly(list.length ? list : [1, 2].map((n) => ({ id: `co-${n}`, name: `CO ${n}`, short: `CO ${n}`, editable: true })));
}

/** Whole percentages adding up to 100, as even as they can be. */
function evenly(list) {
  const each = Math.floor(100 / list.length);
  return list.map((c, i) => ({ ...c, percent: each + (i < 100 - each * list.length ? 1 : 0) }));
}

/* ---------- loading ---------- */

async function load(file) {
  fileInput.value = ""; // the input lets go of the file
  if (!file) return;
  try {
    const text = await file.text();
    read = readCourse(text);
    dropZone.hidden = true;
    structurePicker.hidden = false;
    const courses = await loadCatalog();
    const matches = matchCourses(courses, read.code);
    structureSelect.replaceChildren(
      el("option", "", "None"),
      ...courses.map((c) => Object.assign(el("option", "", `${c.course_code} · ${c.college}`), { value: c.id })),
    );
    structureSelect.value = matches.length === 1 ? matches[0].id : "";
    useStructure(matches.length === 1 ? matches[0] : null);
    if (matches.length > 1) say(`${matches.length} courses in the catalogue could be ${read.code}: choose its structure.`);
    else if (!matches.length) say(`${read.code || "This course"} isn't in the course catalogue: choose its structure, if it's there under another code${model() ? "" : ", or its grading model"}.`);
  } catch (error) {
    if (!(error instanceof CourseFileError)) console.error(error);
    say(error instanceof CourseFileError ? error.message : "This file couldn't be read. Is it the course's score export (CSV)?", true);
  }
}

/** Pair the export's course with a catalogue entry (or none), and show them. */
function useStructure(entry) {
  structure = entry ? structureOf(entry) : null;
  const radio = structure?.model && section.querySelector(`input[name=faculty-model][value=${structure.model}]`);
  if (radio) radio.checked = true;
  course = { ...read, sessions: paired(read.sessions, structure) };
  categories = [];
  typePercents.clear();
  stopUnfolding();
  say("");
  show();
}

/**
 * The export's sessions, with the catalogue's word on each assignment (how many times its scores count, and whether
 * it's a group assignment), and the catalogue's assignments not graded yet at the end (`future`). Assignments are
 * then numbered A1, A2, … in order.
 */
function paired(sessions, structure) {
  const known = structure?.assignments ?? [];
  const used = new Set();
  const result = sessions.map((s) => {
    if (s.kind !== "assignment") return s;
    const match = known.find((a) => !used.has(a) && sameTitle(a.title, s.title));
    if (!match) return { ...s };
    used.add(match);
    return { ...s, multiplier: match.multiplier, group: match.group };
  });
  known.filter((a) => !used.has(a)).forEach((a) => result.push({
    kind: "assignment", future: true, title: a.title, multiplier: a.multiplier, group: a.group,
    due: null, median: null, average: null, students: 0, outcomes: [], uses: [],
  }));
  let n = 0;
  return result.map((s) => (s.kind === "assignment" ? { ...s, short: `A${++n}` } : s));
}

function forget() {
  stopUnfolding();
  read = null;
  structure = null;
  course = null;
  net?.stop();
  net = null;
  categories = [];
  typePercents.clear();
  view.hidden = true;
  dropZone.hidden = false;
  structurePicker.hidden = true;
  say("");
}

/* ---------- showing ---------- */

function show() {
  if (!course) return;
  stopUnfolding();
  if (!model()) {
    view.hidden = true;
    return say("Choose this course's grading model to see it.");
  }
  say("");
  const isCO = model() === "co";
  if (!categories.length || !!categories[0].editable !== isCO) categories = isCO ? coCategories() : typeCategories();

  view.hidden = false;
  $(".faculty__title").textContent = [course.code, course.title].filter(Boolean).join(" · ") || "Course";
  const classes = course.sessions.filter((s) => s.kind === "class").length;
  const assignments = course.sessions.filter((s) => s.kind === "assignment" && !s.future).length;
  const toCome = course.sessions.filter((s) => s.future).length;
  const outcomes = new Set(course.sessions.flatMap((s) => s.outcomes)).size;
  $(".faculty__meta").textContent = [
    course.section,
    `${classes} class${classes === 1 ? "" : "es"} and ${assignments} assignment${assignments === 1 ? "" : "s"} graded so far`,
    toCome ? `${toCome} assignment${toCome === 1 ? "" : "s"} to come` : "",
    `${outcomes} LO/HC${outcomes === 1 ? "" : "s"} scored`,
    course.unplaced ? `${course.unplaced} in-class score${course.unplaced === 1 ? "" : "s"} without a class left out` : "",
  ].filter(Boolean).join(" · ");
  drawCourseTimeline($(".faculty__timeline"), course.sessions, { multipliers: isCO });
  listOutcomes();
  showOutcomes();

  $(".faculty__weights-title").textContent = isCO ? "Course Outcomes" : "Assessment types";
  listWeights();
  drawDiagram();
}

/**
 * The LOs and HCs in a table (see js/outcomes.js for which is which): LOs first, then HCs, then class participation
 * and NA, each in alphabetical order, with the CO each is in (from the catalogue) and the sessions it was scored in.
 * The catalogue's LO/HCs not scored yet are listed too.
 */
function listOutcomes() {
  const where = new Map();
  const coOf = new Map((structure?.outcomes ?? []).flatMap((o) => o.los.map((lo) => [outcomeKey(lo), o])));
  course.sessions.forEach((s) => s.outcomes.forEach((name) => {
    if (!where.has(name)) where.set(name, []);
    where.get(name).push(s);
  }));
  const scored = new Set([...where.keys()].map(outcomeKey));
  coOf.forEach((_, key) => {
    if (!scored.has(key)) where.set((structure.outcomes.flatMap((o) => o.los)).find((lo) => outcomeKey(lo) === key), []);
  });
  const order = (name) => KINDS.findIndex((k) => k.kind === outcomeKind(name));
  const rows = [...where].map(([name, sessions]) => ({ name, sessions }))
    .sort((a, b) => order(a.name) - order(b.name) || a.name.localeCompare(b.name));
  const kindLabel = (name) => ({
    lo: `LO (${outcomeCourse(name)})`, hc: "HC", participation: "Class participation", na: "None (NA)",
  })[outcomeKind(name)];

  outcomeRows.replaceChildren(...rows.map(({ name, sessions }) => {
    const numbered = sessions.filter((s) => s.kind === "class" && s.number !== null).map((s) => s.number);
    const scoredIn = [
      numbered.length ? `Class${numbered.length === 1 ? "" : "es"} ${numbered.join(", ")}` : "",
      ...sessions.filter((s) => s.kind === "class" && s.number === null).map((s) => s.title),
      sessions.filter((s) => s.kind === "assignment").map((s) => s.short).join(", "),
    ].filter(Boolean).join(" · ");
    const row = el("tr");
    const co = coOf.get(outcomeKey(name));
    const coCell = el("td", "", co ? co.short : "–");
    if (co) coCell.title = co.name;
    row.append(el("td", "", name), el("td", "", kindLabel(name)), coCell, el("td", "", scoredIn || "Not scored yet"));
    if (!sessions.length) row.classList.add("is-unscored");
    return row;
  }));
}

/** The LO/HCs as a table or as a network, whichever is pressed. */
function showOutcomes() {
  const chosen = section.querySelector(".faculty__views [aria-pressed=true]").dataset.view;
  table.hidden = chosen !== "table";
  network.hidden = chosen !== "network";
  net?.stop();
  net = chosen === "network" && course ? drawOutcomeNetwork(network.querySelector("svg"), course.sessions) : null;
  net?.sizeAssignments(assignmentWeight);
}

/** An assignment's weight, for its size in the network: its multiplier in the CO model, its percentage in the AT model. */
function assignmentWeight(session) {
  if (model() === "co") return session.multiplier;
  return categories.find((c) => c.id === `a-${session.short}`)?.percent ?? 0;
}

/**
 * The categories, one row each: its name and percentage (fields while editing), and for a CO, beneath, what it is and
 * its LOs. Percentages that don't add up to 100 are warned of.
 */
function listWeights() {
  const losOf = coLOs();
  // The AT model's percentages are asked for until every category has one.
  const asking = missingPercents();
  askText.hidden = !asking;
  // A group's categories (Classroom Scores') come under a row of its own, with their total.
  const groupTotal = (group) => {
    const members = categories.filter((c) => c.group === group);
    return members.some((c) => c.percent === null) ? "–" : `${members.reduce((a, c) => a + c.percent, 0)}%`;
  };
  const groupRows = new Map();
  weightList.replaceChildren(...categories.flatMap((c, i) => {
    const rows = [];
    if (c.group && categories[i - 1]?.group !== c.group) {
      const head = el("li", "faculty__weight faculty__group");
      const total = el("span", "faculty__weight-percent", groupTotal(c.group));
      head.append(el("span", "faculty__weight-name", c.group), total);
      groupRows.set(c.group, total);
      rows.push(head);
    }
    const row = el("li", `faculty__weight${c.group ? " faculty__weight--member" : ""}`);
    rows.push(row);
    const head = el("div", "faculty__weight-head");
    row.append(head);
    const name = c.editable && editing ? el("input", "faculty__co-name") : el("span", "faculty__weight-name", c.name);
    if (c.editable && editing) {
      name.value = c.name;
      name.setAttribute("aria-label", "Course Outcome's name");
      name.addEventListener("input", () => {
        c.name = c.short = name.value.trim() || "CO";
        drawDiagram();
      });
    }
    head.append(name);
    if (editing || asking) {
      const percent = el("input", "faculty__percent");
      Object.assign(percent, { type: "number", min: 0, max: 100, step: 1, value: c.percent ?? "" });
      if (c.percent === null) percent.classList.add("is-missing");
      percent.setAttribute("aria-label", `${c.name}: percentage of the grade`);
      percent.addEventListener("input", () => {
        c.percent = percent.value.trim() === "" ? null : Math.max(0, Number(percent.value) || 0);
        percent.classList.toggle("is-missing", c.percent === null);
        if (!c.editable) typePercents.set(c.id, c.percent);
        if (c.group) groupRows.get(c.group).textContent = groupTotal(c.group);
        askText.hidden = !missingPercents();
        drawDiagram();
      });
      head.append(percent, el("span", "faculty__unit", "%"));
    } else head.append(el("span", "faculty__weight-percent", `${c.percent}%`));
    if (c.editable && editing && categories.length > 1) {
      const remove = el("button", "faculty__remove", "×");
      remove.type = "button";
      remove.setAttribute("aria-label", `Remove ${c.name}`);
      remove.addEventListener("click", () => {
        categories = categories.filter((x) => x !== c);
        listWeights();
        drawDiagram();
      });
      head.append(remove);
    }
    if (c.full) row.append(el("p", "faculty__co-full", c.full));
    const los = losOf.get(c.id) ?? [];
    if (los.length) row.append(el("p", "faculty__co-los", los.map(shortOutcome).join(" · ")));
    return rows;
  }));
  addOutcome.disabled = categories.length >= MAX_OUTCOMES;
  addOutcome.hidden = model() !== "co" || !editing;
}

/**
 * Each CO's LO/HCs (by category id), as the export names them where it scored them: the catalogue's, and in "Other",
 * every LO/HC scored that's in no other CO (the HCs among them).
 */
function coLOs() {
  const scored = new Map(course.sessions.flatMap((s) => (s.typical ? [s.typical].flat() : [])).map((t) => [outcomeKey(t.outcome ?? ""), t.outcome]));
  const result = new Map();
  const claimed = new Set();
  categories.filter((c) => c.editable).forEach((c) => {
    const los = (c.los ?? []).map((lo) => scored.get(outcomeKey(lo)) ?? lo);
    los.forEach((lo) => claimed.add(outcomeKey(lo)));
    result.set(c.id, los);
  });
  const other = categories.find((c) => c.editable && c.name === "Other");
  if (other) result.set(other.id, [...scored.values()].filter((lo) => lo && !claimed.has(outcomeKey(lo))));
  return result;
}

/**
 * The course as a typical student did it, in the shape the diagrams take (js/data.js): a class's one score if most of
 * the section was scored in it (in the in-class category of its assessment type), and an assignment's LO/HCs most of
 * them were scored on (see typicalAssignment in js/course-csv.js), with the categories' percentages and the
 * assignments' multipliers. Each score is the median student's or the average student's (the median or the mean of
 * the section's scores), rounded to a whole score.
 */
function typicalCourse() {
  const isCO = model() === "co";
  const weightOf = (id) => (isCO ? 0 : (categories.find((c) => c.id === id)?.percent ?? 0) / 100);
  const inClass = IN_CLASS.map((c) => ({ id: `type-${normal(c.name)}`, name: c.name, shortName: c.short, multiplier: 1 }));
  const sessions = [];
  const scores = [];
  course.sessions.forEach((s, i) => {
    const id = `s${i}`;
    if (s.kind === "class") {
      const type = s.typical?.type?.toLowerCase();
      sessions.push({ id, type: `type-${normal(CLASS_TYPES[type] ?? OTHER_CLASS_TYPE)}`, name: sessionName(s) });
      if (s.typical) scores.push({ id: `x${scores.length}`, session: id, lo: s.typical.outcome ?? "ClassParticipation", score: Math.round(s.typical[student]) });
    } else {
      sessions.push({ id, type: `a-${s.short}`, name: s.title });
      (s.typical ?? []).forEach((t) => scores.push({ id: `x${scores.length}`, session: id, lo: t.outcome, score: Math.round(t[student]) }));
    }
  });
  const assignments = course.sessions.filter((s) => s.kind === "assignment")
    .map((s) => ({ id: `a-${s.short}`, name: s.title, shortName: s.short, multiplier: s.multiplier ?? 1 }));
  const losOf = coLOs();
  const used = new Set(sessions.map((x) => x.type));
  return {
    code: course.code,
    sessions,
    scores,
    // In the CO model, the in-class categories no class went in are left out: there they're only the scores' origins.
    assessmentTypes: [...inClass.filter((t) => !isCO || used.has(t.id)), ...assignments].map((t) => ({ ...t, weight: weightOf(t.id) })),
    groups: [
      { id: "in-class", name: "In class", types: inClass.map((t) => t.id) },
      { id: "assignments", name: "Assignments", types: assignments.map((t) => t.id) },
    ],
    // In the AT model the LO/HCs are only the scores' origins: all of them, in one outcome that carries no weight.
    outcomes: isCO
      ? categories.map((c) => ({ id: c.id, name: c.short, weight: c.percent / 100, los: losOf.get(c.id) ?? [] }))
      : [{ id: "all", name: "LO/HCs", weight: 0, los: [...new Set(scores.map((x) => x.lo))] }],
    loShort: Object.fromEntries(scores.map((x) => [x.lo, shortOutcome(x.lo)])),
  };
}

/** The diagram, the present grade and its letter, for `typical` (the whole course so far, unless the semester's playing). */
function drawDiagram(typical, timing = {}) {
  // Nothing is shown until every category has its percentage.
  const waiting = missingPercents();
  waitingText.hidden = !waiting;
  [figureRow, present, playButtons].forEach((node) => (node.hidden = waiting));
  const sum = categories.reduce((a, c) => a + (c.percent ?? 0), 0);
  total.textContent = sum === 100 || waiting ? "" : `These percentages add up to ${sum}%, not 100%.`;
  total.hidden = sum === 100 || waiting;
  if (waiting) {
    stopUnfolding();
    shownCourse = null;
    return;
  }
  typical ??= typicalCourse();
  const isCO = model() === "co";
  shownCourse = typical;
  chart.render({ ...(isCO ? coFrame : assessmentTypeFrame)(typical, stage, { sandbox: true, area: AREA, sized: true }), ...timing });
  drawShares(typical);
  drawKey();
  const grade = (isCO ? coModel : assessmentTypeModel)(typical).final;
  gradeText.textContent = format(grade);
  gradeText.style.background = grade === null ? "" : mellowFill(grade);
  letterText.textContent = grade === null ? "" : letterOf(grade);
  if (!isCO) net?.sizeAssignments(assignmentWeight); // their percentages are their sizes
}

/**
 * Beneath the bins, a bar naming each, as wide as it is, with its percentage (hatched while it has no scores); in the
 * CO model, a second beneath it of each LO/HC's share (see drawLOBar).
 */
function drawShares(typical) {
  const isCO = model() === "co";
  const result = isCO ? coModel(typical).outcomes : assessmentTypeModel(typical).types;
  fillBar(sharesBar, result.map((c, i) => ({ id: c.id, name: isCO ? c.name : c.shortName, weight: c.weight, scored: c.scores.length > 0, tone: i % 2 })), barLabels);
  loBar.toggleAttribute("hidden", !isCO); // an svg element has no `hidden` property
  if (isCO) drawLOBar(typical);
}

const LO_BAR = { bar: 18, gap: 3, coGap: 12, char: 6.2, angle: 40, nameChars: 16 };

/**
 * The CO model's LO/HCs, drawn like the key beside the bins but across: a segment for each, as long as its share of
 * the grade (its CO's, split by how many of the CO's scores are on it, or evenly while the CO has none), in its average
 * score's soft colour and split by thin lines into its scores, LO/HCs parted by small gaps and COs by larger ones. Each is
 * named, with its share, at a slant down to the right beneath it.
 */
function drawLOBar(typical) {
  const width = loBar.getBoundingClientRect().width;
  if (!width) return;
  const items = coModel(typical).outcomes.flatMap((co, i) => co.los.map((lo, j) => {
    // A score and its copies are one application (one piece of the segment).
    const applications = new Map();
    lo.scores.forEach((x) => applications.set(x.copyOf ?? x.key, (applications.get(x.copyOf ?? x.key) ?? 0) + 1));
    return {
      newCO: i > 0 && j === 0,
      name: (typical.loShort[lo.id] ?? shortOutcome(lo.id)).slice(0, LO_BAR.nameChars),
      full: lo.id,
      weight: co.scores.length ? lo.weight : co.weight / co.los.length,
      average: lo.average,
      pieces: [...applications.values()],
    };
  }));
  const gaps = items.slice(1).reduce((a, it) => a + (it.newCO ? LO_BAR.coGap : LO_BAR.gap), 0);
  const all = items.reduce((a, it) => a + it.weight, 0) || 1;
  const room = Math.max(0, width - gaps);
  const slant = Math.sin((LO_BAR.angle * Math.PI) / 180);
  const longest = Math.max(0, ...items.map((it) => `${it.name} ${percent(it.weight)}`.length));
  const height = LO_BAR.bar + 10 + longest * LO_BAR.char * slant + 8;
  loBar.setAttribute("viewBox", `0 0 ${width} ${height}`);
  loBar.style.height = `${height}px`;
  let at = 0;
  loBar.innerHTML = items.map((it, k) => {
    if (k) at += it.newCO ? LO_BAR.coGap : LO_BAR.gap;
    const len = (room * it.weight) / all;
    const x = at;
    at += len;
    const count = it.pieces.reduce((a, n) => a + n, 0);
    let cut = x;
    const cuts = it.pieces.slice(0, -1).map((n) => {
      cut += (len * n) / count;
      return `<line class="key__cut" x1="${cut}" x2="${cut}" y1="0" y2="${LO_BAR.bar}"/>`;
    }).join("");
    const fill = it.average === null ? 'class="lo-bar__empty"' : `class="key__plain" fill="${softFill(it.average)}"`;
    const cx = x + len / 2;
    const y = LO_BAR.bar + 10;
    const label = slantedLabel(cx, y, it.name, percent(it.weight));
    return `<g class="${it.average === null ? "is-zero" : ""}" data-lo="${escapeText(it.full)}"><title>${escapeText(it.full)}: ${percent(it.weight)}</title><rect ${fill} x="${x}" y="0" width="${len}" height="${LO_BAR.bar}"/>${cuts}${label}</g>`;
  }).join("");
}

const escapeText = (text) => text.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

/** A bar's segments ({ name, weight, scored, tone }), each as wide as its share. */
/** A name and its share, at a slant down to the right from (x, y). */
const slantedLabel = (x, y, name, share) => `<text class="lo-bar__name" transform="translate(${x},${y}) rotate(${LO_BAR.angle})" text-anchor="start">${escapeText(name)} <tspan class="key__share">${share}</tspan></text>`;

/**
 * A bar's segments ({ id, name, weight, scored, tone }), each as wide as its share, named inside it with its
 * percentage; a segment whose name doesn't fit in it, as drawn, is named (with its percentage) at a slant beneath the
 * bar instead, in `labels` (an svg).
 */
function fillBar(bar, cats, labels) {
  const all = cats.reduce((a, c) => a + c.weight, 0) || 1;
  let at = 0;
  const placed = cats.map((c) => {
    const share = c.weight / all;
    const segment = el("div", `weights__segment weights__segment--${c.tone}${c.scored ? "" : " is-empty"}`);
    segment.setAttribute("role", "listitem");
    Object.assign(segment.style, { left: `${at * 100}%`, width: `${share * 100}%` });
    const name = el("span", "weights__name", c.name);
    segment.append(name, el("span", "weights__percent", percent(c.weight)));
    segment.title = `${c.name}: ${percent(c.weight)}`;
    segment.dataset.cat = c.id;
    const centre = at + share / 2;
    at += share;
    return { c, segment, name, centre };
  });
  bar.replaceChildren(...placed.map((p) => p.segment));
  if (!labels) return;
  // Measured as drawn: a name cut off (wider than its segment) moves beneath, at a slant.
  const width = bar.getBoundingClientRect().width;
  const slanted = width ? placed.filter((p) => p.name.scrollWidth > p.name.clientWidth + 0.5 || p.name.scrollWidth > p.segment.clientWidth - 4) : [];
  slanted.forEach((p) => p.segment.classList.add("is-angled"));
  const slant = Math.sin((LO_BAR.angle * Math.PI) / 180);
  const longest = Math.max(0, ...slanted.map((p) => `${p.c.name} ${percent(p.c.weight)}`.length));
  const height = slanted.length ? 6 + longest * LO_BAR.char * slant + 8 : 0;
  labels.toggleAttribute("hidden", !slanted.length);
  labels.setAttribute("viewBox", `0 0 ${width || 1} ${height || 1}`);
  labels.style.height = `${height}px`;
  labels.innerHTML = slanted.map((p) => slantedLabel(p.centre * width, 6, p.c.name, percent(p.c.weight))).join("");
}

/**
 * Beside the bins, on their right and as tall as them, the key to where their scores came from: LO/HCs in the AT
 * model, assessments in the CO model. The bins keep their shape at the foot of their svg.
 */
function drawKey() {
  const box = diagramSvg.getBoundingClientRect();
  if (!box.width || !shownCourse) return;
  const scale = Math.min(box.width / VIEW.w, box.height / VIEW.h);
  const top = box.height - VIEW.h * scale;
  drawOriginKey(keySvg, model(), shownCourse, { from: top + SPAN.base * scale, to: top + SPAN.top * scale, height: box.height, plain: true, tint: softFill, nameChars: 12, stacked: true });
  light();
}
// The key and the LO/HC bar are drawn in pixels: again whenever the diagram's size changes.
new ResizeObserver(() => {
  drawKey();
  if (shownCourse) drawShares(shownCourse);
}).observe(diagramSvg);

/** The score a diagram element shows: its band's (a copy's band shows the score it copies). */
function scoreOf(node) {
  const band = node?.closest?.("g.token");
  return band ? band.__data__.copyOf ?? band.__data__.key : null;
}

/** Each score's origin (its place in originsOf, for the key), LO/HC and category (an AT type, or the COs it's in). */
function placesOf(typical) {
  const isCO = model() === "co";
  const typeOf = new Map(typical.sessions.map((x) => [x.id, x.type]));
  const origins = new Map(originsOf(model(), typical).map((o, i) => [o.id, i]));
  return new Map(typical.scores.map((x) => [x.id, {
    origin: origins.get(isCO ? typeOf.get(x.session) : x.lo),
    lo: x.lo,
    cats: isCO ? typical.outcomes.filter((o) => o.los.includes(x.lo)).map((o) => o.id) : [typeOf.get(x.session)],
  }]));
}

/**
 * Light up what's pointed at and the rest fade: a score, with its origin in the key and its place in the bar beneath
 * the bins (its LO/HC in the CO model, its category in the AT model); or an origin, an LO/HC or a category, with
 * its scores.
 */
function light() {
  if (!shownCourse) return;
  const places = placesOf(shownCourse);
  const ids = new Set();
  places.forEach((p, id) => {
    if (!lit) return;
    if (lit.score === id || (lit.origin !== undefined && p.origin === lit.origin) || (lit.lo && p.lo === lit.lo) || (lit.cat && p.cats.includes(lit.cat))) ids.add(id);
  });
  const score = lit?.score ? places.get(lit.score) : null;
  diagramSvg.classList.toggle("is-lighting", lit !== null);
  diagramSvg.querySelectorAll("g.token").forEach((g) => g.classList.toggle("is-lit", ids.has(g.__data__.copyOf ?? g.__data__.key)));
  const origin = score ? score.origin : lit?.origin;
  keySvg.classList.toggle("is-lighting", origin !== undefined);
  keySvg.querySelectorAll("[data-origin]").forEach((g) => g.classList.toggle("is-lit", Number(g.dataset.origin) === origin));
  // Beneath the bins: in the CO model the LO/HC bar lights up (the scores' LO/HC), in the AT model the category bar.
  const isCO = model() === "co";
  const lo = score && isCO ? score.lo : lit?.lo;
  loBar.classList.toggle("is-lighting", lo !== undefined);
  loBar.querySelectorAll("[data-lo]").forEach((g) => g.classList.toggle("is-lit", g.dataset.lo === lo));
  const cats = score && !isCO ? score.cats : lit?.cat ? [lit.cat] : null;
  sharesBar.classList.toggle("is-lighting", cats !== null);
  sharesBar.querySelectorAll("[data-cat]").forEach((seg) => seg.classList.toggle("is-lit", Boolean(cats?.includes(seg.dataset.cat))));
}

const sameLit = (a, b) => a === b || (a && b && a.score === b.score && a.origin === b.origin && a.lo === b.lo && a.cat === b.cat);

function point(next) {
  if (sameLit(lit, next)) return;
  lit = next;
  light();
}

/** A course score's letter grade: the highest whose lower bound it reaches (at two decimal places, as it's shown). */
function letterOf(grade) {
  const shown = Math.round(grade * 100) / 100;
  return letters.find((row) => shown >= row.min)?.letter ?? "";
}

/** The semester from its start: each session's scores arriving in turn, with the grade so far; then the course as it is. */
function unfold() {
  stopUnfolding();
  const typical = typicalCourse();
  const last = typical.sessions.findLastIndex((s) => typical.scores.some((x) => x.session === s.id));
  const steps = [-1, ...typical.sessions.slice(0, last + 1).map((_, i) => i)].map((upTo) => {
    const held = new Set(typical.sessions.slice(0, upTo + 1).map((s) => s.id));
    return { ...typical, scores: typical.scores.filter((x) => held.has(x.session)) };
  });
  steps.forEach((sofar, i) => unfolding.push(setTimeout(() => drawDiagram(sofar, { ease: "smooth", duration: 450, stagger: 0 }), i * 650)));
}

function stopUnfolding() {
  unfolding.forEach(clearTimeout);
  unfolding = [];
}

/** Show the scores, each category's average ("melt") or the grade ("final"); pressing the shown one again goes back. */
function setStage(next) {
  stopUnfolding();
  stage = stage === next ? "fill" : next;
  // The button pressed says how to go back: to the scores.
  const names = { melt: "Show category averages", final: "Show total average" };
  section.querySelectorAll(".faculty__play [data-action]").forEach((b) => {
    if (b.dataset.action === "unfold") return;
    b.setAttribute("aria-pressed", String(b.dataset.action === stage));
    b.textContent = b.dataset.action === stage ? "Show the scores" : names[b.dataset.action];
  });
  drawDiagram();
}

/* ---------- wiring ---------- */

fileInput.addEventListener("change", () => load(fileInput.files[0]));
structureSelect.addEventListener("change", async () => {
  const courses = await loadCatalog();
  useStructure(courses.find((c) => String(c.id) === structureSelect.value) ?? null);
});
loadCatalog(); // ready by the time a file is dropped
dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("is-over");
});
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("is-over"));
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("is-over");
  load(e.dataTransfer.files[0]);
});
// A file dropped beside the drop zone isn't opened by the browser in place of the page.
window.addEventListener("dragover", (e) => e.preventDefault());
window.addEventListener("drop", (e) => e.preventDefault());

section.querySelectorAll("input[name=faculty-model]").forEach((radio) => radio.addEventListener("change", show));
editButton.addEventListener("click", () => {
  editing = !editing;
  editButton.setAttribute("aria-pressed", String(editing));
  editButton.textContent = editing ? "Done" : "Edit";
  listWeights();
});
section.querySelectorAll(".faculty__student button").forEach((button) => button.addEventListener("click", () => {
  student = button.dataset.student;
  section.querySelectorAll(".faculty__student button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
  stopUnfolding();
  drawDiagram();
}));
// Pointing at an origin in the key lights up its scores, with what it carries by the pointer; pointing at a score in
// the bins lights up just that score.
const figure = $(".faculty__figure");
const pointKey = (e) => {
  const item = e.target.closest("[data-origin]");
  if (!item || !shownCourse) return hideTip();
  const origin = Number(item.dataset.origin);
  point({ origin });
  showTip(keyTip, figure, e, contributions(model(), shownCourse)[origin]);
};
function hideTip() {
  keyTip.hidden = true;
  point(null);
}
keySvg.addEventListener("pointermove", pointKey);
keySvg.addEventListener("focusin", pointKey);
keySvg.addEventListener("pointerleave", hideTip);
keySvg.addEventListener("focusout", hideTip);
diagramSvg.addEventListener("pointerover", (e) => {
  const id = scoreOf(e.target);
  point(id ? { score: id } : null);
});
diagramSvg.addEventListener("pointerleave", () => point(null));
// Pointing at an LO/HC in the bar beneath the bins, or at a category, lights up its scores.
loBar.addEventListener("pointerover", (e) => {
  const lo = e.target.closest("[data-lo]")?.dataset.lo;
  point(lo ? { lo } : null);
});
loBar.addEventListener("pointerleave", () => point(null));
sharesBar.addEventListener("pointerover", (e) => {
  const cat = e.target.closest("[data-cat]")?.dataset.cat;
  point(cat ? { cat } : null);
});
sharesBar.addEventListener("pointerleave", () => point(null));
section.querySelector(".faculty__play").addEventListener("click", (e) => {
  const action = e.target.closest("[data-action]")?.dataset.action;
  if (action === "unfold") unfold();
  else if (action) setStage(action);
});
addOutcome.addEventListener("click", () => {
  const n = categories.length + 1;
  categories.push({ id: `co-${Date.now()}`, name: `CO ${n}`, short: `CO ${n}`, percent: 0, editable: true });
  listWeights();
  drawDiagram();
  weightList.querySelector("li:last-child .faculty__co-name")?.select();
});
$(".faculty__clear").addEventListener("click", forget);
section.querySelectorAll(".faculty__views button").forEach((button) => button.addEventListener("click", () => {
  section.querySelectorAll(".faculty__views button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
  showOutcomes();
}));
