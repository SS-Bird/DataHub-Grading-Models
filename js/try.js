// Entry point for the Try It Yourself page: both models' diagrams of an example course, above its timeline.
// The course is edited on the timeline: scores (click one, or a "+" slot), and the sessions themselves (drag one along
// the line to move it, drag a hollow class or assignment from its right onto it to add one, and click one for its menu:
// its weight, or removing it). Beneath the timeline, the class structure is edited (assignments, COs and their LO/HCs),
// with the preset examples under it; beside it, buttons play the semester, show each category's average, switch to the
// alternate style, and save the example for the other pages.
// Shares are dragged in the bars beneath each diagram; beneath each grade, each LO/HC's and each assignment's share of
// it is listed (their headings shown on hover). On each
// diagram's outer side, a key shows where its scores came from (js/origin-key.js): pointing at an origin
// there lights up all its scores, in both diagrams and on the timeline. Pointing at one score (on the timeline or in a
// diagram) lights up just that score, everywhere it lands; clicking a score in a diagram opens it on the timeline.
// Either model can be shown alone or both side by side, drawn as bins or, as the alternate style, as ring diagrams,
// whose weights are dragged around their ring instead of in bars.

import { createStore, MAX_LOS, MAX_OUTCOMES } from "./store.js";
import { createChart } from "./chart.js";
import { createWeightBar } from "./weights.js";
import { createTimeline } from "./timeline.js";
import { TRY, assessmentTypeFrame, coFrame } from "./scenes.js";
import { VARIANTS, VARIANT_VIEW, PIE, contributions, originsOf } from "./variants.js";
import { drawOriginKey, showTip } from "./origin-key.js";
import { ringControl } from "./ring.js";
import { assessmentTypeModel, coModel, format } from "./grading.js";
import { mellowFill } from "./palette.js";
import { plainPresets } from "./data.js";
import { attachSuggestions } from "./suggest.js";
import { loadCatalog, searchCatalog } from "./catalog.js";
import { saveExample } from "./saved-example.js";
import { createGuide } from "./guide.js";

const escape = (text) => text.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

const page = document.querySelector(".page");
const section = document.querySelector(".sandbox");
const store = createStore(plainPresets);
const timelineSvg = section.querySelector(".sandbox__timeline svg");
// Naming an LO/HC (renaming one, or adding one from a score's menu) suggests Minerva's LOs, found by name or course
// code ("ss154"), and shown as "#TimeSeriesAnalysis"; naming a CO suggests Minerva's COs ("Econometrics and Economic Systems").
let catalog = [];
loadCatalog().then((entries) => (catalog = entries));
const suggestions = (kind) => (query) => searchCatalog(catalog, kind, query).map((e) => ({ value: e.tag, label: escape(e.tag), note: e.code }));
const searchLOs = suggestions("LO");
const searchCOs = suggestions("CO");

const timeline = createTimeline(timelineSvg, store, { editable: true, searchLOs });

const MODELS = {
  at: { frame: assessmentTypeFrame, grade: (c) => assessmentTypeModel(c).final },
  co: { frame: coFrame, grade: (c) => coModel(c).final },
};

let style = "bins"; // or "pie" (the ring diagram)
let lit = null; // what is pointed at: { score } (an id), or { model, origin } (a place in originsOf), or nothing
const RING_CROP = 56; // the ring diagram leaves off the room above it kept for a title

const panels = [...section.querySelectorAll(".panel[data-model]")].map((el) => {
  const model = el.dataset.model;
  const bins = el.querySelector(".panel__bins");
  const pie = el.querySelector(".panel__pie");
  ringControl(pie, store, model);
  const pieChart = createChart(pie, VARIANT_VIEW);
  pie.setAttribute("viewBox", `0 ${RING_CROP} ${VARIANT_VIEW.w} ${VARIANT_VIEW.h - RING_CROP}`);
  return {
    el, model, bins, pie, pieChart,
    key: el.querySelector(".origin-key"),
    tip: el.querySelector(".key-tip"),
    binsChart: createChart(bins, TRY.view),
    shares: el.querySelector(".shares"),
    label: el.querySelector(".panel__grade-label"),
    worths: el.querySelector(".panel__worths"),
    grade: el.querySelector(".panel__grade"),
  };
});

/* ---------- Drawing ---------- */

const isComplete = (c) => c.sessions.every((s) => c.scores.some((x) => x.session === s.id));

let averaged = false; // "Show category averages": each category melted into its average
let shown = null; // the course the diagrams show, when not the store's (a semester unfolding)
let unfolding = [];

/** A list of what each LO/HC or assignment is worth ({ name, share }), its names cut off where they run out of room. */
const worthList = (rows, cls = "") => `<ul class="panel__los${cls}">${rows.map(({ name, share }) => `
  <li${share > 0 ? "" : ' class="is-zero"'}><span class="panel__lo-name" title="${escape(name)}">${escape(name)}</span><span>${Math.round(share * 100)}%</span></li>`).join("")}</ul>`;

/** Draw both models for `course` (the store's, unless a semester is unfolding), averaged or not. */
function render(course = shown ?? store.get(), timing = {}) {
  panels.forEach((p) => {
    p.binsChart.render({ ...MODELS[p.model].frame(course, averaged ? "melt" : "fill", { sandbox: true, sized: true }), ...timing });
    const pie = VARIANTS.donut[averaged ? "within" : "fill"](p.model, course, {});
    p.pieChart.render({ ...pie, texts: pie.texts.filter((t) => t.key !== "title"), duration: 600, stagger: 0, ...timing });
    const grade = MODELS[p.model].grade(course);
    p.label.textContent = isComplete(course) ? "Final grade" : "Present grade";
    p.grade.textContent = format(grade);
    p.grade.style.background = grade === null ? "" : mellowFill(grade);
    // What each LO/HC is worth, then each assignment: preset in the Assessment Type Model, so said in italics.
    const preset = p.model === "at";
    p.worths.innerHTML = `
      <div class="panel__worth">
        <p class="side__title panel__los-title">Share of the grade from each LO/HC</p>
        ${worthList(loShares(p.model, course))}
      </div>
      <div class="panel__worth">
        <p class="side__title panel__los-title${preset ? " is-preset" : ""}">Share of the grade from each assignment</p>
        ${worthList(assignmentShares(p.model, course), preset ? " is-preset" : "")}
      </div>
      ${preset ? '<p class="panel__fine">Assignment worth in AT model is preset.</p>' : ""}`;
  });
  drawKeys(course);
  light();
}

/**
 * How much of the grade each assignment (and the in-class scores) is worth: in the Assessment Type Model, its preset
 * weight; in the CO Model, its scores' share of the grade so far.
 */
function assignmentShares(model, course) {
  if (model === "co") return contributions("co", course).map((o) => ({ name: o.name, share: o.share }));
  const total = course.assessmentTypes.reduce((sum, t) => sum + t.weight, 0) || 1;
  return course.assessmentTypes.map((t) => ({ name: t.shortName, share: t.weight / total }));
}

/** The semester from its start: each session's scores arriving in turn, with the grade so far; then the course as it is. */
function unfold() {
  stopUnfolding();
  const course = store.get();
  const steps = [[], ...course.sessions.map((_, i) => course.sessions.slice(0, i + 1))].map((sessions) => {
    const held = new Set(sessions.map((s) => s.id));
    return { ...course, scores: course.scores.filter((s) => held.has(s.session)) };
  });
  steps.forEach((sofar, i) => unfolding.push(setTimeout(() => {
    shown = i < steps.length - 1 ? sofar : null;
    render(sofar, { ease: "smooth", duration: 450, stagger: 0 });
  }, i * 650)));
}

function stopUnfolding() {
  unfolding.forEach(clearTimeout);
  unfolding = [];
  shown = null;
}

/**
 * How much of the grade each LO/HC is responsible for, given the scores so far ({ name, share }, in the course's order).
 * In the Assessment Type Model, an LO/HC carries its scores' shares of their assessment types; in the CO Model, its
 * share of its CO, by how many of the CO's (multiplied) scores are its own. COs without scores yet don't count.
 */
function loShares(model, course) {
  if (model === "at") return contributions("at", course).map((o) => ({ name: o.name, share: o.share }));
  const outcomes = coModel(course).outcomes;
  const scored = outcomes.filter((o) => o.scores.length).reduce((sum, o) => sum + o.weight, 0) || 1;
  return outcomes.flatMap((o) => o.los.map((lo) => ({ name: course.loShort[lo.id] ?? lo.id, share: lo.weight / scored })));
}

/**
 * Each key: beside the bins, on their outer side (the Assessment Type Model's mirrored, on their left) and as tall as them, its bar running from their floor to their top (they're drawn at the
 * foot of their svg, keeping their shape); or beneath the ring diagram, its bar as wide as the ring (centred in its svg),
 * so the ring can take the whole width.
 */
function drawKeys(course = shown ?? store.get()) {
  panels.forEach((p) => {
    const box = (style === "bins" ? p.bins : p.pie).getBoundingClientRect();
    if (!box.width) return;
    if (style === "bins") {
      const scale = Math.min(box.width / TRY.view.w, box.height / TRY.view.h);
      const top = box.height - TRY.view.h * scale;
      drawOriginKey(p.key, p.model, course, { from: top + TRY.span.base * scale, to: top + TRY.span.top * scale, height: box.height, plain: true, nameChars: 9, mirror: p.model === "at" });
    } else {
      const h = VARIANT_VIEW.h - RING_CROP;
      const scale = Math.min(box.width / VARIANT_VIEW.w, box.height / h);
      const left = (box.width - VARIANT_VIEW.w * scale) / 2 + box.left - p.key.getBoundingClientRect().left;
      drawOriginKey(p.key, p.model, course, { from: left + (PIE.cx - PIE.r) * scale, to: left + (PIE.cx + PIE.r) * scale, below: true, plain: true, nameChars: 12 });
    }
  });
}

let bars = [];
let barsBuiltFor = ""; // the categories the weight bars were last built for

/** Weight bars are built for a fixed set of categories, so they are rebuilt when the categories change. */
function renderWeights() {
  const course = store.get();
  const now = JSON.stringify([course.assessmentTypes.map((t) => [t.id, t.shortName]), course.outcomes.map((o) => [o.id, o.name, o.los])]);
  if (now !== barsBuiltFor) {
    barsBuiltFor = now;
    bars = [...section.querySelectorAll(".weights__bar")].map((el) => {
      el.replaceChildren();
      return createWeightBar(el, store, el.dataset.list, { horizontal: true });
    });
    alignShares();
  }
  bars.forEach((b) => b.render());
}

/** Line each shares bar up with its diagram's bins (or, beneath a pie, let it span the diagram). */
function alignShares() {
  panels.forEach((p) => {
    const box = p.bins.getBoundingClientRect();
    if (style !== "bins" || !box.width) {
      Object.assign(p.shares.style, { marginLeft: "", width: "" });
      return;
    }
    // The bins keep their shape, centred across the svg (wherever it sits beside its key): work out their scale and
    // where their left edge falls.
    const scale = Math.min(box.width / TRY.view.w, box.height / TRY.view.h);
    const left = box.left - p.shares.parentElement.getBoundingClientRect().left + (box.width - TRY.view.w * scale) / 2;
    p.shares.style.marginLeft = `${left + TRY.area.x * scale}px`;
    p.shares.style.width = `${TRY.area.w * scale}px`;
  });
}
/** Line the bars and keys up with the diagrams again, wherever they now are. */
function relayout() {
  alignShares();
  drawKeys();
  light();
}
// Each diagram is watched, since showing one model or both resizes them without resizing the page; a panel's entrance
// animation (a slight scale) skews measurements while it plays, so they're taken again once it ends.
const resized = new ResizeObserver(relayout);
panels.forEach((p) => {
  resized.observe(p.bins);
  resized.observe(p.pie);
  p.el.addEventListener("animationend", relayout);
});

/* ---------- Lighting up a score, on the timeline and in the diagrams ---------- */

/** The score id a diagram element shows: a bin's band (and its copies) or a pie's slice. */
function scoreOf(el) {
  const band = el?.closest?.("g.token");
  if (band) return band.__data__.copyOf ?? band.__data__.key;
  return el?.closest?.("path.slice")?.__data__?.score ?? null;
}

/** The ids of the scores from one origin of a model: an LO/HC (Assessment Type Model) or an assessment (CO Model). */
function scoresFrom(model, origin) {
  const course = store.get();
  const id = originsOf(model, course)[origin]?.id;
  const typeOf = new Map(course.sessions.map((s) => [s.id, s.type]));
  return new Set(course.scores.filter((s) => (model === "at" ? s.lo : typeOf.get(s.session)) === id).map((s) => s.id));
}

function light() {
  const ids = !lit ? new Set() : lit.score ? new Set([lit.score]) : scoresFrom(lit.model, lit.origin);
  panels.forEach((p) => {
    for (const svg of [p.bins, p.pie]) svg.classList.toggle("is-lighting", lit !== null);
    p.bins.querySelectorAll("g.token").forEach((g) => g.classList.toggle("is-lit", ids.has(g.__data__.copyOf ?? g.__data__.key)));
    p.pie.querySelectorAll("path.slice").forEach((path) => path.classList.toggle("is-lit", ids.has(path.__data__.score)));
    // The origin pointed at stands out in its own key.
    const own = lit?.model === p.model && lit.origin !== undefined;
    p.key.classList.toggle("is-lighting", own);
    p.key.querySelectorAll("[data-origin]").forEach((g) => g.classList.toggle("is-lit", own && Number(g.dataset.origin) === lit.origin));
  });
  timelineSvg.classList.toggle("is-lighting", lit !== null);
  timelineSvg.querySelectorAll(".tl-token").forEach((g) => g.classList.toggle("is-lit", ids.has(g.dataset.score)));
}

const same = (a, b) => a === b || (a && b && a.score === b.score && a.model === b.model && a.origin === b.origin);

function show(next) {
  if (same(next, lit)) return;
  lit = next;
  light();
}

const pointedScore = (el) => {
  const id = el.closest(".tl-token")?.dataset.score;
  return id ? { score: id } : null;
};
timelineSvg.addEventListener("pointerover", (e) => show(pointedScore(e.target)));
timelineSvg.addEventListener("pointerleave", () => show(null));
timelineSvg.addEventListener("focusin", (e) => show(pointedScore(e.target)));
timelineSvg.addEventListener("focusout", () => show(null));

// Pointing at an origin in a key lights up all its scores, with a label by the pointer saying what it carries.
panels.forEach((p) => {
  const point = (e) => {
    const item = e.target.closest("[data-origin]");
    if (!item) return hideTip(p);
    const origin = Number(item.dataset.origin);
    show({ model: p.model, origin });
    showTip(p.tip, p.el, e, contributions(p.model, store.get())[origin]);
  };
  p.key.addEventListener("pointermove", point);
  p.key.addEventListener("focusin", point);
  p.key.addEventListener("pointerleave", () => hideTip(p));
  p.key.addEventListener("focusout", () => hideTip(p));
});

function hideTip(p) {
  p.tip.hidden = true;
  show(null);
}

// Pointing at a score in a diagram lights up just that score, in both diagrams and on the timeline.
const diagrams = section.querySelector(".panels");
diagrams.addEventListener("pointerover", (e) => {
  if (e.target.closest(".origin-key")) return;
  const id = scoreOf(e.target);
  show(id ? { score: id } : null);
});
diagrams.addEventListener("pointerleave", () => show(null));
// Clicking a score in a diagram opens it on the timeline, to change or remove it.
diagrams.addEventListener("click", (e) => {
  const id = scoreOf(e.target);
  if (id) timeline.editScore(id, e.target.closest("g.token, path.slice"));
});

/* ---------- Class structure: assignments, COs and their LO/HCs ---------- */

// Beneath the timeline, everything about the class's structure: each assignment's name, weight (how many times its
// scores count in the CO model) and removal (assignments and classes are added on the timeline); each CO's name and
// removal, with its LO/HCs (renamed, removed, or added by name, suggesting Minerva's); and adding a CO.
const structure = section.querySelector(".structure");
const MULTIPLIERS = [1, 2, 3, 4, 5];

attachSuggestions(structure, "[data-rename='lo'], .structure__add-lo", searchLOs);
attachSuggestions(structure, "[data-rename='outcome']", searchCOs);

/** A field for one name; `kind` and `id` say what it renames. */
const field = (kind, id, name, label, cls = "") => `<input class="${cls}" value="${escape(name)}" data-rename="${kind}" data-id="${escape(id)}" aria-label="${escape(label)}">`;

const removeButton = (attr, id, name) => `<button type="button" class="structure__remove" ${attr}="${escape(id)}" aria-label="Remove ${escape(name)}">×</button>`;

function renderStructure() {
  // Redrawn after every change, so keep the place of whichever field has focus (Tab may have just moved it on).
  const focused = structure.contains(document.activeElement) ? { ...document.activeElement.dataset } : null;
  const course = store.get();
  const los = course.outcomes.flatMap((o) => o.los);
  // Assignments (name, weight, remove), then the COs side by side, each with its LO/HCs, and a button to add a CO
  // beneath them. A row's "×" shows when the row is pointed at (or tabbed into).
  structure.innerHTML = `
    <div class="structure__group" role="group" aria-label="Assignments and their weights">
      ${course.assessmentTypes.map((t) => `
        <div class="structure__row">
          ${t.id === "class" ? `<span class="structure__fixed">${escape(t.name)}</span>` : field("assignment", t.id, t.name, `Name of ${t.name}`)}
          <select data-multiplier="${escape(t.id)}" aria-label="How many times ${escape(t.name)} scores count in the CO model">
            ${MULTIPLIERS.map((n) => `<option value="${n}" ${n === t.multiplier ? "selected" : ""}>×${n}</option>`).join("")}
          </select>
          ${t.id === "class" ? '<span class="structure__remove" aria-hidden="true"></span>' : removeButton("data-remove-type", t.id, t.name)}
        </div>`).join("")}
      <p class="structure__fine">Add an assignment or class by dragging it onto the timeline. Weights only influence the CO model.</p>
    </div>
    <div class="structure__cos">
    <div class="structure__co-list">
    ${course.outcomes.map((co) => `
      <div class="structure__group" role="group" aria-label="${escape(co.name)} and its LO/HCs">
        <div class="structure__row">
          ${field("outcome", co.id, co.name, `Name of ${co.name}: type to search Minerva's COs`, "structure__co")}
          ${course.outcomes.length > 1 ? removeButton("data-remove-outcome", co.id, co.name) : ""}
        </div>
        ${co.los.map((lo) => `
          <div class="structure__row">
            ${field("lo", lo, lo, `Name of ${lo}: type to search Minerva's LOs`)}
            ${los.length > 1 ? removeButton("data-remove-lo", lo, lo) : ""}
          </div>`).join("")}
        <input class="structure__add-lo" data-outcome="${escape(co.id)}" placeholder="+ Add an LO/HC" aria-label="Add an LO/HC to ${escape(co.name)}: type its name or course code" ${los.length >= MAX_LOS ? "disabled" : ""}>
      </div>`).join("")}
    </div>
    <button type="button" class="structure__add" data-add-outcome ${course.outcomes.length >= MAX_OUTCOMES ? "disabled" : ""}>+ Add a CO</button>
    </div>`;
  if (!focused) return;
  const again = focused.rename
    ? structure.querySelector(`[data-rename="${focused.rename}"][data-id="${CSS.escape(focused.id)}"]`)
    : focused.outcome && structure.querySelector(`.structure__add-lo[data-outcome="${CSS.escape(focused.outcome)}"]`);
  again?.focus();
}

/** Add the LO/HC named in an "Add an LO/HC" field to its CO. */
function addLOFrom(input) {
  const name = input.value.trim();
  if (name) store.addLO(input.dataset.outcome, name);
}

/** A new CO's name: "CO 3", … */
function freshOutcome() {
  const taken = store.get().outcomes.map((o) => o.name);
  let n = taken.length + 1;
  while (taken.includes(`CO ${n}`)) n += 1;
  return `CO ${n}`;
}

// A name changes when its field is left (or Enter is pressed); an empty name, or an LO/HC name already in use, is
// refused. An LO/HC is added by picking a suggestion, or by typing its name and pressing Enter (leaving adds nothing).
structure.addEventListener("change", (e) => {
  const el = e.target;
  if (el.matches("[data-multiplier]")) return store.setMultiplier(el.dataset.multiplier, Number(el.value));
  if (el.matches(".structure__add-lo")) return void (!e.isTrusted && addLOFrom(el));
  const { rename, id } = el.dataset;
  const name = el.value.trim();
  const done = name && (rename === "assignment" ? (store.renameAssignment(id, name), true)
    : rename === "outcome" ? (store.renameOutcome(id, name), true)
    : name === id || store.renameLO(id, name));
  if (!done) renderStructure();
});
structure.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  if (e.target.matches(".structure__add-lo")) {
    e.preventDefault();
    addLOFrom(e.target);
  } else if (e.target.matches("input")) {
    e.target.blur();
  }
});
structure.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button || button.disabled) return;
  if (button.dataset.removeType) store.removeAssignment(button.dataset.removeType);
  else if (button.dataset.removeOutcome) store.removeOutcome(button.dataset.removeOutcome);
  else if (button.dataset.removeLo) store.removeLO(button.dataset.removeLo);
  else if ("addOutcome" in button.dataset) {
    const id = store.addOutcome(freshOutcome());
    const name = structure.querySelector(`[data-rename="outcome"][data-id="${CSS.escape(id ?? "")}"]`);
    name?.focus();
    name?.select();
  }
});

/* ---------- Controls: model shown, diagram style, presets ---------- */

function setMode(mode) {
  page.dataset.mode = mode;
  section.querySelectorAll("[data-mode-choice]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.modeChoice === mode)));
  alignShares();
}

function setStyle(next) {
  style = next;
  const toggle = section.querySelector("[data-style-toggle]");
  toggle.setAttribute("aria-pressed", String(style === "pie"));
  toggle.textContent = style === "pie" ? "Bar Diagram" : "Alternative DataViz Style: Ring Diagram";
  panels.forEach((p) => {
    p.bins.toggleAttribute("hidden", style !== "bins"); // svg elements have no `hidden` property
    p.pie.toggleAttribute("hidden", style !== "pie");
  });
  section.classList.toggle("sandbox--pie", style === "pie");
  panels.forEach((p) => p.key.removeAttribute("style")); // drawn afresh, beside or beneath
  alignShares();
  drawKeys();
  light();
}

function renderPresets() {
  section.querySelectorAll("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.preset === store.preset())));
}

section.addEventListener("click", (e) => {
  const preset = e.target.closest("[data-preset]");
  if (preset) store.load(preset.dataset.preset);
  if (e.target.closest("[data-action='sandbox-reset']")) store.load();
  const choice = e.target.closest("[data-mode-choice]");
  if (choice) setMode(choice.dataset.modeChoice);
  if (e.target.closest("[data-style-toggle]")) setStyle(style === "pie" ? "bins" : "pie");
  if (e.target.closest("[data-action='unfold']")) unfold();
  // The example as it is now becomes the Understanding and Calculations pages' example (in this browser).
  if (e.target.closest("[data-action='save-example']")) {
    saveExample(store.get());
    section.querySelector(".sandbox__saved").hidden = false;
  }
  const averages = e.target.closest("[data-action='averages']");
  if (averages) {
    averaged = !averaged;
    averages.setAttribute("aria-pressed", String(averaged));
    averages.textContent = averaged ? "Show the scores" : "Show category averages";
    render();
  }
});

// The diagrams, bars and timeline all follow the course: whatever changes it, they update together.
store.subscribe(() => {
  stopUnfolding(); // an edit shows the course as it now is
  section.querySelector(".sandbox__saved").hidden = true; // what was saved is no longer what's shown
  renderWeights();
  timeline.render();
  render();
  renderPresets();
  renderStructure();
});

/* ---------- Guides ---------- */

createGuide(section.querySelector(".guide-button"), [
  {
    title: "How to set up an example",
    steps: [
      { target: ".sandbox__timeline svg", text: "This is the semester. Classes sit above the line, assignments hang below it, and the shaded part has happened so far." },
      { target: ".tl-slot", text: "Click a <strong>+</strong> to add a score: choose its value (0–5) and its LO/HC." },
      { target: ".tl-token", text: "Click a score to change or remove it." },
      { target: ".tl-new", text: "Drag a class or an assignment onto the line to add one. Drag a session's dot to move it; click a session to change its weight or remove it." },
      { target: ".structure", text: "Rename assignments, COs and LO/HCs, set weights, and add LO/HCs and COs here. Start typing a name to search Minerva's." },
      { target: ".shares .weights__bar", text: "Drag the edges between categories to change their share of the grade." },
      { target: ".sandbox__presets", text: "Or start from a preset example." },
    ],
  },
  {
    title: "How to read the diagrams",
    steps: [
      { target: ".panel__bins, .panel__pie", text: "Each bin is a category: an assessment type in the Assessment Type Model, a CO in the CO Model. Its width is its share of the grade." },
      { target: ".panel__bins, .panel__pie", text: "Each band is one score, coloured by its value. A bin is always full, so the more scores it holds, the less each one counts." },
      { target: ".panel__grade", text: "The grade so far: each bin's average, weighted by its share." },
      { target: ".origin-key", text: "Where the scores came from. Point at one to light up its scores everywhere." },
      { target: ".panel__worths", text: "How much of the grade each LO/HC and each assignment carries." },
      { target: ".sandbox__play", text: "Melt each bin into its average, play the semester from its start, or switch to the ring diagram." },
    ],
  },
]);

setMode(page.dataset.mode);
setStyle(style);
renderWeights();
timeline.render();
render();
renderPresets();
renderStructure();
