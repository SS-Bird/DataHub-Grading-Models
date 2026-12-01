// The pool of floating scores on the Understanding Grading Models page, as frames for chart.js.
// Scores keep their ids as keys, so the same scores can drift, gather into circles and then fall into a grade diagram.

import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm";

const TIMING = { ease: "smooth", duration: 1600, stagger: 25 };

const empty = () => ({ rects: [], paths: [], lines: [], tokens: [], texts: [] });

const token = (s, x, y, size, order) => ({ key: s.id, x, y, size, score: s.score, round: true, order });

/** Scores scattered loosely over the view: one per cell of a grid, nudged off-centre (the same way every time). */
export function scatterFrame(scores, view) {
  const random = d3.randomLcg(7);
  const cols = Math.ceil(Math.sqrt((scores.length * view.w) / view.h));
  const rows = Math.ceil(scores.length / cols);
  const cw = view.w / cols;
  const ch = view.h / rows;
  const size = Math.min(cw, ch) * 0.32;
  const f = empty();
  f.tokens = scores.map((s, i) => {
    const x = (i % cols + 0.5 + (random() - 0.5) * 0.6) * cw;
    const y = (Math.floor(i / cols) + 0.5 + (random() - 0.5) * 0.6) * ch;
    return token(s, x, y, size, i);
  });
  return { ...f, ...TIMING };
}

/**
 * Scores gathered into thin circles, one per group ({ id, name, weight, scores }).
 * `labels` names each circle; `weighted` sizes each circle by its group's weight instead of its number of scores.
 */
export function groupFrame(groups, view, { labels = false, weighted = false } = {}) {
  const top = labels ? 40 : 10;
  const children = groups.filter((g) => g.scores.length).map((g) => ({
    g,
    children: g.scores.map((s) => ({ s, value: weighted ? g.weight / g.scores.length : 1 })),
  }));
  const root = d3.pack()
    .size([view.w - 20, view.h - top - 10])
    .padding((node) => (node.depth === 0 ? (labels ? 44 : 18) : 3))(d3.hierarchy({ children }).sum((d) => d.value ?? 0));

  const f = empty();
  root.children?.forEach((group) => {
    const { g } = group.data;
    const cx = group.x + 10;
    const cy = group.y + top;
    f.rects.push({ key: `ring-${g.id}`, cls: "ring", x: cx - group.r, y: cy - group.r, w: 2 * group.r, h: 2 * group.r, rx: group.r });
    if (labels) {
      f.texts.push({ key: `ring-lbl-${g.id}`, x: cx, y: cy - group.r - 12, text: g.name, size: 14, anchor: "middle", cls: "label label--strong" });
    }
    group.children.forEach((leaf) => {
      f.tokens.push(token(leaf.data.s, leaf.x + 10, leaf.y + top, 2 * leaf.r - 2, f.tokens.length));
    });
  });
  return { ...f, ...TIMING };
}

/**
 * The circles laid in a row, in the order their bins will be: each in a slot across `span` ({ x, w }) as wide as its
 * share of the weight (so over its bin, where bins are laid out that way), centred at height `y`.
 * Circles keep areas in proportion to their weights, as large as the narrowest slot allows. `labels` names each
 * circle, alternately above and below so neighbouring names don't collide.
 * `minShare` (the smallest share a group's weight can be dragged to) fixes the scale instead, as large as a group of
 * that share allows, so changing two groups' weights moves and resizes only their two circles.
 */
export function rowFrame(groups, view, { span, y }, { labels = false, minShare = null } = {}) {
  const total = groups.reduce((a, g) => a + g.weight, 0) || 1;
  let at = span.x;
  const slots = groups.map((g) => {
    const w = (span.w * g.weight) / total;
    const slot = { g, cx: at + w / 2, w };
    at += w;
    return slot;
  }).filter((slot) => slot.g.scores.length);
  const k = minShare
    ? Math.min(view.h * 0.16, (span.w * minShare / 2 - 3) / Math.sqrt(minShare))
    : Math.min(view.h * 0.16, ...slots.map(({ g, w }) => (w / 2 - 3) / Math.sqrt(g.weight / total)));
  const f = empty();
  slots.forEach(({ g, cx }, i) => {
    const r = k * Math.sqrt(g.weight / total);
    f.rects.push({ key: `ring-${g.id}`, cls: "ring", x: cx - r, y: y - r, w: 2 * r, h: 2 * r, rx: r });
    if (labels) {
      const below = i % 2 === 1;
      f.texts.push({ key: `ring-lbl-${g.id}`, x: cx, y: below ? y + r + 14 : y - r - 10, text: g.name, size: 12, anchor: "middle", cls: "label label--strong" });
    }
    const root = d3.pack().size([2 * r, 2 * r]).padding(2)(d3.hierarchy({ children: g.scores.map((s) => ({ s })) }).count());
    root.leaves().forEach((leaf) => {
      f.tokens.push(token(leaf.data.s, cx - r + leaf.x, y - r + leaf.y, 2 * leaf.r - 1.5, f.tokens.length));
    });
  });
  return { ...f, ...TIMING };
}

/** Where a line from a node's centre towards (dx, dy) leaves its box (half-width hw, half-height hh). */
function edge(x, y, dx, dy, hw, hh) {
  const t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
  return { x: x + dx * t, y: y + dy * t };
}

/**
 * The groups (course outcomes: { id, name, los, scores }) as a tree each, over the bin it will become
 * (`bins`: id → { x, w, y, h }): the CO a hub at the top, its LOs/HCs branching off beneath it, and each LO's scores
 * fanned out below it as leaves, all joined by solid lines.
 */
export function networkFrame(groups, view, bins) {
  const f = empty();
  const HUB = 28;
  const PILL_H = 28;
  groups.forEach((g) => {
    const bin = bins.get(g.id);
    if (!bin || !g.scores.length) return;
    const cx = bin.x + bin.w / 2;
    const hubY = bin.y + 50;
    f.rects.push({ key: `node-${g.id}`, cls: "net-node net-node--hub", x: cx - HUB, y: hubY - HUB, w: 2 * HUB, h: 2 * HUB, rx: HUB });
    f.texts.push({ key: `node-lbl-${g.id}`, x: cx, y: hubY + 5, text: g.name, size: 14, anchor: "middle", cls: "label label--strong" });

    const los = g.los.filter((lo) => g.scores.some((s) => s.lo === lo));
    const slot = bin.w / los.length;
    const loY = bin.y + 190;
    los.forEach((lo, i) => {
      const lx = bin.x + slot * (i + 0.5);
      const hw = Math.max(30, lo.length * 4 + 12);
      f.rects.push({ key: `node-${lo}`, cls: "net-node", x: lx - hw, y: loY - PILL_H / 2, w: 2 * hw, h: PILL_H, rx: PILL_H / 2 });
      f.texts.push({ key: `hub-${lo}`, x: lx, y: loY + 5, text: lo, size: 13, anchor: "middle", cls: "label label--strong" });
      const a = edge(cx, hubY, lx - cx, loY - hubY, HUB, HUB);
      const b = edge(lx, loY, cx - lx, hubY - loY, hw, PILL_H / 2);
      f.lines.push({ key: `net-${g.id}-${lo}`, cls: "network-line", x1: a.x, y1: a.y, x2: b.x, y2: b.y });

      // The LO's scores on an arc beneath it, each joined to it.
      const own = g.scores.filter((s) => s.lo === lo);
      const r = Math.min(110, slot / 2 - 6);
      const spread = (Math.PI * 7) / 9; // the arc's angle, centred straight down
      const size = Math.max(8, Math.min(24, (spread * r) / Math.max(1, own.length) - 4));
      const R = r - size / 2;
      own.forEach((s, j) => {
        const angle = Math.PI / 2 + (own.length > 1 ? spread * (j / (own.length - 1) - 0.5) : 0);
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        const x = lx + dx * R;
        const y = loY + PILL_H / 2 + 30 + dy * R;
        f.tokens.push(token(s, x, y, size, f.tokens.length));
        const from = edge(lx, loY, x - lx, y - loY, hw, PILL_H / 2);
        const d = Math.hypot(x - lx, y - loY) || 1;
        f.lines.push({
          key: `net-${s.id}`, cls: "network-line network-line--leaf",
          x1: from.x, y1: from.y, x2: x - ((x - lx) / d) * (size / 2), y2: y - ((y - loY) / d) * (size / 2),
        });
      });
    });
  });
  return { ...f, ...TIMING };
}
