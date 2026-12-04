// Entry point: wires the model choice, the example (timeline, weight bars, multipliers)
// and the scroll steps to the shared store.

import { createStore } from "./store.js";
import { createTimeline } from "./timeline.js";
import { createWeightBar } from "./weights.js";
import { createMultipliers } from "./multipliers.js";
import { createChart } from "./chart.js";
import { VIEW, STAGES, SIZED_STAGES, assessmentTypeFrame, coFrame } from "./scenes.js";
import { calculation } from "./formula.js";
import { presets } from "./data.js";
import { withSaved, savedExample, showSavedBanner } from "./saved-example.js";
import { assignmentShares, loShares, scoreShares } from "./shares.js";

const page = document.querySelector(".page");
// The sized-scores pages draw both models as bins of bars sized by score.
const sized = document.body.dataset.variant === "sized";
// An example saved on Simulate a Class is shown first (and offered as a preset) in place of the usual one.
const store = createStore(withSaved(presets));
showSavedBanner();
const savedPreset = document.querySelector("[data-preset='saved']");
if (savedPreset) savedPreset.hidden = !savedExample();
const views = [
  createTimeline(document.querySelector(".timeline"), store),
  ...[...document.querySelectorAll(".weights__bar")].map((el) => createWeightBar(el, store, el.dataset.list)),
  createMultipliers(document.querySelector(".multipliers"), store),
  {
    render: () => document.querySelectorAll("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.preset === store.preset()))),
  },
];

/* ---------- Contributions: what each LO/HC, assignment and score is worth, as bar graphs (Calculations page) ---------- */

const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const shareBars = (rows) => rows.map(({ name, share }) => {
  const percent = Math.round(share * 100);
  return `<li><span class="share-bars__name" title="${escape(name)}">${escape(name)}</span><span class="share-bars__track"><span class="share-bars__bar" style="width:${share * 100}%"></span></span><span class="share-bars__value">${percent}%</span></li>`;
}).join("");

document.querySelectorAll(".contributions__model").forEach((el) => {
  const model = el.dataset.contributions;
  const lists = { los: el.querySelector("[data-shares='los']"), assignments: el.querySelector("[data-shares='assignments']") };
  const scores = el.querySelector("[data-shares='scores']");
  const pct = (share) => `${(share * 100).toFixed(1)}%`;
  views.push({
    render: () => {
      const course = store.get();
      lists.los.innerHTML = shareBars(loShares(model, course));
      lists.assignments.innerHTML = shareBars(assignmentShares(model, course));
      const each = scoreShares(model, course);
      scores.innerHTML = each
        ? `Average contribution of a score: <strong>${pct(each.average)}</strong><br>Range: <strong>${pct(each.min)} – ${pct(each.max)}</strong>`
        : "";
    },
  });
});

/* ---------- Demonstration ---------- */

const demo = document.querySelector(".demo");
// Each model's diagram, with its calculation written out beneath it (on the sized page, within the diagram).
const panels = ["at", "co"].map((model) => {
  const panel = demo.querySelector(`.panel[data-model="${model}"]`);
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

// With an "Apply weights" button, the copying step waits for it: the figure keeps showing the example until it's
// clicked, or until the reader scrolls on, when the copying plays first, then the step scrolled to.
const applyButton = demo.querySelector("[data-action='apply-weights']");
const order = sized ? SIZED_STAGES : STAGES;
const at = (name) => order.indexOf(name === "contributions" ? "final" : name); // the last step comes after the final one
let applied = !applyButton;
let pendingStage = null; // a step to show once the copying has played

/** The stage the figure shows: the example, while the weights wait to be applied. */
// The last step shows the contributions in place of the diagrams, which stay as they were at the final step.
const shown = () => (stage === "replicate" && !applied ? "example" : stage === "contributions" ? "final" : stage);

function drawDemo() {
  const course = store.get();
  panels.forEach((p) => {
    p.chart.render(p.frame(course, shown(), { sized }));
    // The sized page writes its calculation into the diagram itself.
    if (!p.calc) return;
    const html = calculation(course, p.model, shown(), sized);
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
    const next = e.target.dataset.stage;
    steps.forEach((s) => s.classList.toggle("is-active", s.dataset.stage === next));
    demo.dataset.stage = next;
    clearTimeout(pendingStage);
    if (applyButton && at(next) < at("replicate")) applied = false; // back above it: the weights wait again
    if (!applied && at(next) > at("replicate") && page.dataset.mode !== "at") {
      // Scrolled on without applying the weights: the copying plays, then the step scrolled to.
      applied = true;
      stage = "replicate";
      drawDemo();
      pendingStage = setTimeout(() => {
        stage = next;
        drawDemo();
      }, 1100);
      return;
    }
    stage = next;
    drawDemo();
  }),
  { rootMargin: narrow ? "-75% 0px -24% 0px" : "-50% 0px -49% 0px" },
);
steps.forEach((step) => observer.observe(step));
steps[0].classList.add("is-active"); // the first step is read first, before it reaches the middle of the screen

applyButton?.addEventListener("click", () => {
  if (!applied) {
    applied = true;
    return drawDemo();
  }
  // Applied already: play it again, from the example.
  stage = "example";
  drawDemo();
  pendingStage = setTimeout(() => {
    stage = "replicate";
    drawDemo();
  }, 500);
});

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
