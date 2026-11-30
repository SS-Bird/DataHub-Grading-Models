// Dragging the handles on a pie's ring (js/variants.js) to move weight between neighbouring slices.

import { PIE, categoriesOf, pieAngles } from "./variants.js";

export const MIN_SHARE = 0.05; // no category can be dragged below this share of the grade
const STEP = 0.01;
const LISTS = { at: "assessmentTypes", co: "outcomes" };

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const snap = (w) => Math.round(w / STEP) * STEP;

/** Move the edge after category i of `list` to `edge` (a share of the whole, from the start). */
export function moveEdge(store, list, i, edge) {
  const weights = store.get()[list].map((t) => t.weight);
  const total = sum(weights);
  const before = sum(weights.slice(0, i));
  const pair = weights[i] + weights[i + 1];
  const floor = MIN_SHARE * total;
  if (2 * floor > pair) return;
  const upper = clamp(snap(edge * total - before), Math.ceil(floor / STEP - 1e-9) * STEP, Math.floor((pair - floor) / STEP + 1e-9) * STEP);
  weights[i] = upper;
  weights[i + 1] = snap(pair - upper);
  store.setWeights(list, weights);
}

/** Let the handles on the ring of a pie drawn in `svg` (for `model`) be dragged. */
export function ringControl(svg, store, model) {
  const list = LISTS[model];
  const toView = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const angleOf = (p) => (Math.atan2(p.x - PIE.cx, PIE.cy - p.y) + 2 * Math.PI) % (2 * Math.PI);
  let dragging = null;

  svg.addEventListener("pointerdown", (e) => {
    const p = toView(e);
    const r = Math.hypot(p.x - PIE.cx, p.y - PIE.cy);
    if (r < PIE.ring[0] - 14 || r > PIE.ring[1] + 14) return;
    const a = angleOf(p);
    const edges = pieAngles(categoriesOf(model, store.get()).cats).slice(0, -1).map((s) => s.a1);
    const near = edges.map((edge, i) => ({ i, d: Math.abs(edge - a) })).sort((x, y) => x.d - y.d)[0];
    if (!near || near.d * r > 18) return;
    dragging = near.i;
    svg.setPointerCapture(e.pointerId);
    svg.classList.add("is-dragging");
  });
  svg.addEventListener("pointermove", (e) => {
    if (dragging === null) return;
    moveEdge(store, list, dragging, angleOf(toView(e)) / (2 * Math.PI));
  });
  svg.addEventListener("lostpointercapture", () => {
    dragging = null;
    svg.classList.remove("is-dragging");
  });
}
