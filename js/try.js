// Entry point for the Try It Yourself page: both models' diagrams of an example course, above its timeline.
// The course is edited on the timeline: scores (click one, or a "+" slot), and the sessions themselves (drag one along
// the line to move it, drag a hollow class or assignment from its right onto it to add one, a session's "×" removes it, and its
// handle opens its menu, which also sets how many times an assignment counts). Beneath the timeline, toggles open the
// preset examples and a panel for renaming the assignments, LO/HCs and COs.
// Shares are dragged in the bars beneath each diagram (the CO model also shows each LO's share, which follows from its
// scores). Pointing at a score on the timeline lights it up wherever it lands in the diagrams, and the other way round;
// clicking a score in a diagram opens it on the timeline. Either model can be shown alone or both side by side, drawn as
// bins or, as an alternate style, as pies, whose weights are dragged around their ring instead of in bars.

import { createStore } from "./store.js";
import { createChart } from "./chart.js";
import { createWeightBar } from "./weights.js";
import { createTimeline } from "./timeline.js";
import { TRY, assessmentTypeFrame, coFrame } from "./scenes.js";
import { VARIANTS, VARIANT_VIEW } from "./variants.js";
import { ringControl } from "./ring.js";
import { assessmentTypeModel, coModel, format } from "./grading.js";
import { mellowFill } from "./palette.js";
import { plainPresets } from "./data.js";
import { attachSuggestions } from "./suggest.js";
import { loadCatalog, searchCatalog } from "./catalog.js";

const escape = (text) => text.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

const page = document.querySelector(".page");
const section = document.querySelector(".sandbox");
const store = createStore(plainPresets);
const timelineSvg = section.querySelector(".sandbox__timeline svg");
const timeline = createTimeline(timelineSvg, store, { editable: true });

const MODELS = {
  at: { frame: assessmentTypeFrame, grade: (c) => assessmentTypeModel(c).final },
  co: { frame: coFrame, grade: (c) => coModel(c).final },
};

let style = "bins"; // or "pie"
let lit = null; // the id of the score pointed at

const panels = [...section.querySelectorAll(".panel[data-model]")].map((el) => {
  const model = el.dataset.model;
  const bins = el.querySelector(".panel__bins");
  const pie = el.querySelector(".panel__pie");
  ringControl(pie, store, model);
  const pieChart = createChart(pie, VARIANT_VIEW);
  pie.setAttribute("viewBox", `0 56 ${VARIANT_VIEW.w} ${VARIANT_VIEW.h - 56}`); // without the room left for a title
  return {
    el, model, bins, pie, pieChart,
    binsChart: createChart(bins, TRY.view),
    shares: el.querySelector(".shares"),
    label: el.querySelector(".panel__grade-label"),
    grade: el.querySelector(".panel__grade"),
  };
});

/* ---------- Drawing ---------- */

const isComplete = (c) => c.sessions.every((s) => c.scores.some((x) => x.session === s.id));

function render() {
  const course = store.get();
  panels.forEach((p) => {
    p.binsChart.render(MODELS[p.model].frame(course, "fill", { sandbox: true, sized: true }));
    const pie = VARIANTS.donut.fill(p.model, course, {});
    p.pieChart.render({ ...pie, texts: pie.texts.filter((t) => t.key !== "title"), duration: 600, stagger: 0 });
    const grade = MODELS[p.model].grade(course);
    p.label.textContent = isComplete(course) ? "Final grade" : "Present grade";
    p.grade.textContent = format(grade);
    p.grade.style.background = grade === null ? "" : mellowFill(grade);
  });
  light();
}

let bars = [];
let structure = "";

/** Weight bars are built for a fixed set of categories, so they are rebuilt when the categories change. */
function renderWeights() {
  const course = store.get();
  const now = JSON.stringify([course.assessmentTypes.map((t) => [t.id, t.shortName]), course.outcomes.map((o) => [o.id, o.name, o.los])]);
  if (now !== structure) {
    structure = now;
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
    // The bins keep their shape, centred across the svg: work out their scale and where their left edge falls.
    const scale = Math.min(box.width / TRY.view.w, box.height / TRY.view.h);
    const left = (box.width - TRY.view.w * scale) / 2;
    p.shares.style.marginLeft = `${left + TRY.area.x * scale}px`;
    p.shares.style.width = `${TRY.area.w * scale}px`;
  });
}
new ResizeObserver(alignShares).observe(section.querySelector(".panels"));

/* ---------- Lighting up a score, on the timeline and in the diagrams ---------- */

/** The score id a diagram element shows: a bin's band (and its copies) or a pie's slice. */
function scoreOf(el) {
  const band = el?.closest?.("g.token");
  if (band) return band.__data__.copyOf ?? band.__data__.key;
  return el?.closest?.("path.slice")?.__data__?.score ?? null;
}

function light() {
  panels.forEach((p) => {
    for (const svg of [p.bins, p.pie]) svg.classList.toggle("is-lighting", lit !== null);
    p.bins.querySelectorAll("g.token").forEach((g) => g.classList.toggle("is-lit", (g.__data__.copyOf ?? g.__data__.key) === lit));
    p.pie.querySelectorAll("path.slice").forEach((path) => path.classList.toggle("is-lit", path.__data__.score === lit));
  });
  timelineSvg.classList.toggle("is-lighting", lit !== null);
  timelineSvg.querySelectorAll(".tl-token").forEach((g) => g.classList.toggle("is-lit", g.dataset.score === lit));
}

function show(id) {
  if (id === lit) return;
  lit = id;
  light();
}

timelineSvg.addEventListener("pointerover", (e) => show(e.target.closest(".tl-token")?.dataset.score ?? null));
timelineSvg.addEventListener("pointerleave", () => show(null));
timelineSvg.addEventListener("focusin", (e) => show(e.target.closest(".tl-token")?.dataset.score ?? null));
timelineSvg.addEventListener("focusout", () => show(null));

const diagrams = section.querySelector(".panels");
diagrams.addEventListener("pointerover", (e) => show(scoreOf(e.target)));
diagrams.addEventListener("pointerleave", () => show(null));
// Clicking a score in a diagram opens it on the timeline, to change or remove it.
diagrams.addEventListener("click", (e) => {
  const id = scoreOf(e.target);
  if (id) timeline.editScore(id, e.target.closest("g.token, path.slice"));
});

/* ---------- Renaming the assignments, LOs and COs ---------- */

const renames = section.querySelector(".renames");

// Naming an LO/HC suggests Minerva's, found by name or course code ("ss154"), and shown as "#TimeSeriesAnalysis".
let catalog = [];
loadCatalog().then((entries) => (catalog = entries));
attachSuggestions(renames, "[data-rename='lo']", (query) => searchCatalog(catalog, query).map((e) => ({ value: e.tag, label: e.tag, note: e.course })));

/** A field for one name; `kind` and `id` say what it renames. */
const field = (kind, id, name, label, cls = "") => `<input class="${cls}" value="${escape(name)}" data-rename="${kind}" data-id="${escape(id)}" aria-label="${escape(label)}">`;

function renderRenames() {
  // Redrawn after every change, so keep the place of whichever field has focus (Tab may have just moved it on).
  const focused = renames.contains(document.activeElement) ? document.activeElement.dataset : null;
  const course = store.get();
  renames.innerHTML = `
    <div class="renames__group">
      <p class="side__title">Assignments</p>
      ${course.assessmentTypes.filter((t) => t.id !== "class").map((t) => field("assignment", t.id, t.name, `Name of ${t.name}`)).join("")}
    </div>
    ${course.outcomes.map((co) => `
      <div class="renames__group">
        <p class="side__title">CO and its LO/HCs</p>
        ${field("outcome", co.id, co.name, `Name of ${co.name}`, "renames__co")}
        ${co.los.map((lo) => field("lo", lo, lo, `Name of ${lo}: type to search Minerva's LOs and HCs`)).join("")}
      </div>`).join("")}`;
  if (focused) renames.querySelector(`[data-rename="${focused.rename}"][data-id="${CSS.escape(focused.id)}"]`)?.focus();
}

// A name changes when its field is left (or Enter is pressed); an empty name, or an LO name already in use, is refused.
renames.addEventListener("change", (e) => {
  const { rename, id } = e.target.dataset;
  const name = e.target.value.trim();
  const done = name && (rename === "assignment" ? (store.renameAssignment(id, name), true)
    : rename === "outcome" ? (store.renameOutcome(id, name), true)
    : name === id || store.renameLO(id, name));
  if (!done) renderRenames();
});
renames.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.matches("input")) e.target.blur();
});

/* ---------- Controls: model shown, diagram style, presets ---------- */

function setMode(mode) {
  page.dataset.mode = mode;
  section.querySelectorAll("[data-mode-choice]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.modeChoice === mode)));
  alignShares();
}

function setStyle(next) {
  style = next;
  section.querySelector("[data-style-toggle]").setAttribute("aria-pressed", String(style === "pie"));
  panels.forEach((p) => {
    p.bins.toggleAttribute("hidden", style !== "bins"); // svg elements have no `hidden` property
    p.pie.toggleAttribute("hidden", style !== "pie");
  });
  section.classList.toggle("sandbox--pie", style === "pie");
  alignShares();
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
  const toggle = e.target.closest("[data-toggle]");
  if (toggle) {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    document.getElementById(toggle.getAttribute("aria-controls")).hidden = !open;
  }
});

// The diagrams, bars and timeline all follow the course: whatever changes it, they update together.
store.subscribe(() => {
  renderWeights();
  timeline.render();
  render();
  renderPresets();
  renderRenames();
});

setMode(page.dataset.mode);
setStyle(style);
renderWeights();
timeline.render();
render();
renderPresets();
renderRenames();
