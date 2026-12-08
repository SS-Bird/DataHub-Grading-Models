// The grade diagram on its own, for embedding (a browser extension's page, say): Simulate a Class's panel for one
// course, in either model or both, read only and still. Each panel has the model's name, the present (or final)
// grade, what each LO/HC and each assignment is worth, the bins filled with the course's scores, a key to where the
// scores came from, and each category's share of the grade beneath the bins. Pointing at a score lights it up;
// pointing at an origin in the key lights up its scores and says what it carries. Nothing can be changed and nothing
// moves: there's no timeline, no editing and no animation.
//
// It draws with the site's own modules (../../js), so it looks and calculates exactly as the site does; build.mjs
// bundles them, with D3, into one file (dist/grade-diagram.js) that needs nothing from the network.
// The course is the site's example-course format: see README.md.

import { createChart } from "../../js/chart.js";
import { TRY, assessmentTypeFrame, coFrame } from "../../js/scenes.js";
import { assessmentTypeModel, coModel, format, percent } from "../../js/grading.js";
import { originsOf, contributions } from "../../js/variants.js";
import { drawOriginKey, showTip } from "../../js/origin-key.js";
import { assignmentShares, loShares } from "../../js/shares.js";
import { mellowFill } from "../../js/palette.js";

const MODELS = {
  at: { name: "Assessment Type Model", frame: assessmentTypeFrame, grade: (c) => assessmentTypeModel(c).final },
  co: { name: "CO Model", frame: coFrame, grade: (c) => coModel(c).final },
};
const STILL = { duration: 0, stagger: 0 }; // drawn in place: no animation

/**
 * Draw `course` into `container` (emptied first): a panel for each of `models` ("at", "co" or both, in that order).
 * Returns { destroy() }, which empties the container and stops watching its size.
 */
export function renderGradeDiagram(container, course, { models = ["at", "co"] } = {}) {
  const data = checkCourse(course);
  container.replaceChildren();
  const root = el("div", "grade-diagram");
  container.append(root);
  const panels = models.map((model) => {
    if (!MODELS[model]) throw new Error(`Unknown model "${model}": use "at" or "co".`);
    return drawPanel(root, model, data);
  });
  return {
    destroy() {
      panels.forEach((p) => p.destroy());
      container.replaceChildren();
    },
  };
}

/** Fetch the course (JSON, in the example-course format) from `url`, then draw it as renderGradeDiagram does. */
export async function loadGradeDiagram(container, url, options = {}) {
  const response = await fetch(url, options.fetch);
  if (!response.ok) throw new Error(`Couldn't fetch the course from ${url}: ${response.status}`);
  return renderGradeDiagram(container, await response.json(), options);
}

/* ---------- One model's panel ---------- */

function drawPanel(root, model, course) {
  const panel = el("section", "gd-panel");
  panel.dataset.model = model;
  panel.setAttribute("aria-label", MODELS[model].name);

  // Beside the diagram: the model's name, the grade, then what each LO/HC and each assignment is worth.
  const side = el("div", "gd-side");
  const grade = MODELS[model].grade(course);
  const complete = course.sessions.every((s) => course.scores.some((x) => x.session === s.id));
  const chip = el("p", "gd-grade", format(grade));
  if (grade !== null) chip.style.background = mellowFill(grade);
  const preset = model === "at"; // an assignment's worth is preset in the Assessment Type Model
  side.append(
    el("p", "gd-name", MODELS[model].name),
    el("p", "gd-label", complete ? "Final grade" : "Present grade"),
    chip,
    worthList("Share of the grade from each LO/HC", loShares(model, course)),
    worthList("Share of the grade from each assignment", assignmentShares(model, course), preset),
  );
  if (preset) side.append(el("p", "gd-fine", "Assignment worth in AT model is preset."));

  // The bins, with each category's share beneath them, and the key to the scores' origins on their right.
  const figure = el("div", "gd-figure");
  const bins = el("div", "gd-bins");
  const svg = svgEl("svg", "gd-diagram");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `${MODELS[model].name} filled with the course's scores`);
  bins.append(svg, sharesBar(model, course));
  const keyBox = el("div", "gd-key");
  const key = svgEl("svg", "origin-key");
  key.setAttribute("role", "img");
  key.setAttribute("aria-label", "Each origin's share of the grade: point at one to light up its scores");
  keyBox.append(key);
  const tip = el("p", "key-tip");
  tip.hidden = true;
  figure.append(bins, keyBox, tip);

  panel.append(side, figure);
  root.append(panel);

  const chart = createChart(svg, TRY.view);
  chart.render({ ...MODELS[model].frame(course, "fill", { sandbox: true, sized: true }), ...STILL });

  // The key is drawn in pixels, as tall as the bins: again whenever they change size.
  const drawKey = () => {
    const box = svg.getBoundingClientRect();
    if (!box.width) return;
    const scale = Math.min(box.width / TRY.view.w, box.height / TRY.view.h);
    const top = box.height - TRY.view.h * scale;
    drawOriginKey(key, model, course, { from: top + TRY.span.base * scale, to: top + TRY.span.top * scale, height: box.height, plain: true, nameChars: 12, stacked: true });
    light();
  };
  const resized = new ResizeObserver(drawKey);
  resized.observe(svg);

  // Lighting up: a score pointed at in the bins, or an origin's scores from the key (with what it carries, by the pointer).
  let lit = null; // { score } (an id), { origin } (its place in originsOf), or nothing
  function light() {
    const ids = !lit ? new Set() : lit.score ? new Set([lit.score]) : scoresFrom(model, course, lit.origin);
    svg.classList.toggle("is-lighting", lit !== null);
    svg.querySelectorAll("g.token").forEach((g) => g.classList.toggle("is-lit", ids.has(g.__data__.copyOf ?? g.__data__.key)));
    const origin = lit?.origin;
    key.classList.toggle("is-lighting", origin !== undefined);
    key.querySelectorAll("[data-origin]").forEach((g) => g.classList.toggle("is-lit", Number(g.dataset.origin) === origin));
  }
  const point = (next) => {
    if (lit?.score === next?.score && lit?.origin === next?.origin) return;
    lit = next;
    light();
  };
  svg.addEventListener("pointerover", (e) => {
    const band = e.target.closest?.("g.token");
    const id = band ? band.__data__.copyOf ?? band.__data__.key : null;
    point(id ? { score: id } : null);
  });
  svg.addEventListener("pointerleave", () => point(null));
  const pointKey = (e) => {
    const item = e.target.closest("[data-origin]");
    if (!item) return hideTip();
    const origin = Number(item.dataset.origin);
    point({ origin });
    showTip(tip, figure, e, contributions(model, course)[origin]);
  };
  const hideTip = () => {
    tip.hidden = true;
    point(null);
  };
  key.addEventListener("pointermove", pointKey);
  key.addEventListener("focusin", pointKey);
  key.addEventListener("pointerleave", hideTip);
  key.addEventListener("focusout", hideTip);

  return { destroy: () => resized.disconnect() };
}

/** The ids of the scores from one origin: an LO/HC (Assessment Type Model) or an assessment type (CO Model). */
function scoresFrom(model, course, origin) {
  const id = originsOf(model, course)[origin]?.id;
  const typeOf = new Map(course.sessions.map((s) => [s.id, s.type]));
  return new Set(course.scores.filter((s) => (model === "at" ? s.lo : typeOf.get(s.session)) === id).map((s) => s.id));
}

/** A titled list of names and their shares of the grade ({ name, share }); its title shows while it's pointed at. */
function worthList(title, rows, preset = false) {
  const box = el("div", "gd-worth");
  const list = el("ul", `gd-worth-list${preset ? " is-preset" : ""}`);
  rows.forEach(({ name, share }) => {
    const item = el("li", share > 0 ? "" : "is-zero");
    const label = el("span", "gd-worth-name", name);
    label.title = name;
    item.append(label, el("span", "", `${Math.round(share * 100)}%`));
    list.append(item);
  });
  box.append(el("p", `gd-worth-title${preset ? " is-preset" : ""}`, title), list);
  return box;
}

/** Beneath the bins, each category's share of the grade, as wide as its bin (read only; hatched while it has no scores). */
function sharesBar(model, course) {
  const result = model === "co" ? coModel(course).outcomes : assessmentTypeModel(course).types;
  const all = result.reduce((a, c) => a + c.weight, 0) || 1;
  const bar = el("div", "gd-shares");
  bar.setAttribute("role", "list");
  bar.setAttribute("aria-label", "Each category's share of the grade");
  let at = 0;
  result.forEach((c, i) => {
    const share = c.weight / all;
    const name = model === "co" ? c.name : c.shortName;
    const segment = el("div", `gd-segment gd-segment--${i % 2}${share < 0.12 ? " is-narrow" : ""}${c.scores.length ? "" : " is-empty"}`);
    segment.setAttribute("role", "listitem");
    segment.title = `${name}: ${percent(c.weight)}`;
    Object.assign(segment.style, { left: `${at * 100}%`, width: `${share * 100}%` });
    segment.append(el("span", "gd-segment-name", name), el("span", "gd-segment-percent", percent(c.weight)));
    bar.append(segment);
    at += share;
  });
  return bar;
}

/* ---------- The course ---------- */

/**
 * The course, checked: every session's type, every score's session and every CO's weight must be there. Missing
 * optional parts (groups, loShort, multipliers) are filled in. Throws an Error saying what's wrong otherwise.
 */
export function checkCourse(course) {
  const fail = (why) => { throw new Error(`Grade diagram: ${why}`); };
  if (!course || typeof course !== "object") fail("the course must be an object.");
  for (const key of ["sessions", "scores", "assessmentTypes", "outcomes"]) {
    if (!Array.isArray(course[key])) fail(`the course has no "${key}" list.`);
  }
  const types = new Set(course.assessmentTypes.map((t) => t.id));
  const sessions = new Set(course.sessions.map((s) => s.id));
  course.sessions.forEach((s) => types.has(s.type) || fail(`session "${s.id}" has type "${s.type}", which isn't in assessmentTypes.`));
  course.scores.forEach((s) => {
    if (!sessions.has(s.session)) fail(`score "${s.id}" is in session "${s.session}", which isn't in sessions.`);
    if (!Number.isFinite(s.score) || s.score < 0 || s.score > 5) fail(`score "${s.id}" must be a number from 0 to 5.`);
  });
  course.assessmentTypes.forEach((t) => Number.isFinite(t.weight) || fail(`assessment type "${t.id}" has no weight.`));
  course.outcomes.forEach((o) => {
    if (!Number.isFinite(o.weight)) fail(`outcome "${o.id}" has no weight.`);
    if (!Array.isArray(o.los)) fail(`outcome "${o.id}" has no "los" list.`);
  });
  return {
    ...course,
    groups: course.groups ?? [],
    loShort: course.loShort ?? {},
    assessmentTypes: course.assessmentTypes.map((t) => ({ multiplier: 1, shortName: t.name, ...t })),
  };
}

/* ---------- Elements ---------- */

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

const svgEl = (tag, cls) => {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  if (cls) node.setAttribute("class", cls);
  return node;
};
