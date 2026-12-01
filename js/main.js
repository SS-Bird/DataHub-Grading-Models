// Entry point: wires the model choice, the example (timeline, weight bars, multipliers)
// and the scroll steps to the shared store.

import { createStore } from "./store.js";
import { createTimeline } from "./timeline.js";
import { createWeightBar } from "./weights.js";
import { createMultipliers } from "./multipliers.js";
import { createChart } from "./chart.js";
import { VIEW, STAGES, assessmentTypeFrame, coFrame } from "./scenes.js";
import { calculation } from "./formula.js";

const page = document.querySelector(".page");
// The sized-scores pages draw both models as bins of bars sized by score.
const sized = document.body.dataset.variant === "sized";
const store = createStore();
const views = [
  createTimeline(document.querySelector(".timeline"), store),
  ...[...document.querySelectorAll(".weights__bar")].map((el) => createWeightBar(el, store, el.dataset.list)),
  createMultipliers(document.querySelector(".multipliers"), store),
  {
    render: () => document.querySelectorAll("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.preset === store.preset()))),
  },
];

/* ---------- Demonstration ---------- */

const demo = document.querySelector(".demo");
// Each model's diagram, with its calculation written out beneath it (on the sized page, within the diagram).
const panels = ["at", "co"].map((model) => {
  const panel = demo.querySelector(`[data-model="${model}"]`);
  return {
    model,
    chart: createChart(panel.querySelector("svg"), VIEW),
    calc: panel.querySelector(".calc"),
    frame: model === "at" ? assessmentTypeFrame : coFrame,
  };
});
let stage = STAGES[0];
// The section knows its stage, so the figure can show the example to edit during the first step (Calculations page).
demo.dataset.stage = stage;

function drawDemo() {
  const course = store.get();
  panels.forEach((p) => {
    p.chart.render(p.frame(course, stage, { sized }));
    // The sized page writes its calculation into the diagram itself.
    if (!p.calc) return;
    const html = calculation(course, p.model, stage, sized);
    if (p.calc.innerHTML !== html) p.calc.innerHTML = html;
  });
}

// Edits can arrive many times a second while dragging, so redraw the demo at most once per animation frame.
let pending = false;
function scheduleDemo() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    drawDemo();
  });
}

// A step becomes active when it crosses the middle of the viewport
// (lower down on small screens, where the figure fills the top of the screen).
// Both models' sidebars have a step for every stage, so they stay level with each other.
const steps = [...demo.querySelectorAll(".step")];
const narrow = window.matchMedia("(max-width: 50rem)").matches;
const observer = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    stage = e.target.dataset.stage;
    demo.dataset.stage = stage;
    steps.forEach((s) => s.classList.toggle("is-active", s.dataset.stage === stage));
    drawDemo();
  }),
  { rootMargin: narrow ? "-75% 0px -24% 0px" : "-50% 0px -49% 0px" },
);
steps.forEach((step) => observer.observe(step));

/* ---------- Controls ---------- */

// The header's Calculations menu links here with a hash naming the model to show.
const HASH_MODES = { "#assessment-type-model": "at", "#co-based-model": "co", "#side-by-side": "split" };

/** Where the example is edited: its own section (original page), or the first step, beside it in the figure. */
const exampleTarget = () => document.querySelector(".example, .step[data-stage='example']");

function followHash(hash) {
  const mode = HASH_MODES[hash];
  if (!mode) return;
  setMode(mode);
  exampleTarget().scrollIntoView({ behavior: "smooth" });
}

function setMode(mode) {
  page.dataset.mode = mode;
  document.querySelectorAll("[data-mode-choice]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.modeChoice === mode)));
}

document.addEventListener("click", (e) => {
  const link = e.target.closest("a[href*='#']");
  if (link && link.pathname === location.pathname && HASH_MODES[link.hash]) {
    e.preventDefault();
    history.replaceState(null, "", link.hash);
    followHash(link.hash);
  }
  const choice = e.target.closest("[data-mode-choice]");
  if (choice) {
    setMode(choice.dataset.modeChoice);
    if ("scroll" in choice.dataset) exampleTarget().scrollIntoView({ behavior: "smooth" });
  }
  const preset = e.target.closest("[data-preset]");
  if (preset) store.load(preset.dataset.preset);
  if (e.target.closest("[data-action='reset']")) store.load();
});

store.subscribe(() => {
  views.forEach((v) => v.render());
  scheduleDemo();
});

views.forEach((v) => v.render());
setMode(page.dataset.mode);
followHash(location.hash);
drawDemo();
