// A key to where a diagram's scores came from (their origins: LOs in the Assessment Type Model, assessment types in
// the CO Model): a bar of each origin's share of the grade, split into its applications, with each origin named.
// Pointing at an origin can show what is said of it in a label by the pointer (`showTip`).

import { contributions } from "./variants.js";
import { mellowFill } from "./palette.js";

const KEY = { bar: 18, labelX: 28, line: 24, gap: 12 };
const share = (v) => `${(v * 100).toFixed(1)}%`;
/** Text made safe to write into markup: names come from the course, which may have been fetched. */
const esc = (text) => String(text).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

/** What is said of an origin: its name and share of the grade, then (on hover) its applications and their worth. */
export function describe(o) {
  const worths = o.applications.map((a) => a.share);
  const n = worths.length;
  const lo = Math.min(...worths);
  const hi = Math.max(...worths);
  return {
    name: o.name,
    share: `${Math.round(o.share * 100)}%`,
    fine: !n ? ["No applications yet"] : [
      `${n} application${n === 1 ? "" : "s"}`,
      n === 1 ? `worth ${share(hi)}` : `each worth ${share(lo)}${hi - lo > 5e-4 ? `–${share(hi)}` : ""}, ${share(o.share / n)} on average`,
    ],
  };
}

/**
 * Label centres along the key, pushed apart so none overlap (each needs `sizes[i]` of room, centred on it) and kept
 * within its length.
 */
function spread(ideal, sizes, length) {
  const at = [...ideal];
  at.forEach((v, i) => { at[i] = Math.max(v, i ? at[i - 1] + (sizes[i - 1] + sizes[i]) / 2 : sizes[0] / 2); });
  for (let i = at.length - 1; i >= 0; i--) {
    at[i] = Math.min(at[i], i < at.length - 1 ? at[i + 1] - (sizes[i] + sizes[i + 1]) / 2 : length - sizes[i] / 2);
  }
  return at;
}

const LABEL = { char: 8.6, pad: 14, row: 40 }; // a key label's width per character, the space around it, and a row's height beneath a bar

/**
 * The key, in pixels, beside or beneath the diagram it describes: a bar running `from` → `to` (beside, from the
 * diagram's floor up to its top, the svg as tall as `height`; beneath, from left to right), a segment per origin in its
 * colour (as long as its share), split by thin lines into its applications, with each origin named beside or beneath it.
 * Beside, the first origin is at the bottom, as in the diagram's stacks; beneath, it is on the left, and the names
 * take two rows when they don't fit in one, each with its share beneath it. `plain` colours each origin by its average
 * score instead of its origin colour, for when the scores keep their rubric colours. Origins are parted by small gaps.
 * `mirror` puts a key beside a diagram's left: the bar on its right, the names to its left. An origin carrying none of
 * the grade gets the class `is-zero`. `stacked` (beside) puts each share beneath its name rather than after it; `tint`, with `plain`, is the colour for an average (mellowFill unless given). Each origin is a `g` with `data-origin` (its place in originsOf), for pointing at. Names longer than `nameChars` are
 * cut off (their whole name is in the label given on hover).
 */
export function drawOriginKey(svg, model, course, { from, to, below = false, height, plain = false, tint = mellowFill, nameChars = Infinity, mirror = false, stacked = false }) {
  const keyBox = svg.getBoundingClientRect();
  if (!keyBox.width) return;
  // Mirrored (beside, on a diagram's left), the bar runs down the key's right edge with the names to its left.
  const barX = mirror ? keyBox.width - KEY.bar : 0;
  const origins = contributions(model, course);
  // Origins are parted by gaps; the bar, gaps and all, spans the diagram.
  const gaps = KEY.gap * Math.max(0, origins.filter((o) => o.share > 0).length - 1);
  const dir = below ? 1 : -1; // beneath, left to right; beside, bottom up
  const room = Math.max(0, Math.abs(to - from) - gaps);
  let at = from - dir * KEY.gap;
  const parts = origins.map((o, i) => {
    const len = room * o.share;
    if (len > 0) at += dir * KEY.gap;
    const start = dir > 0 ? at : at - len;
    at += dir * len;
    // Long names (an LO/HC's) are cut off after `nameChars` characters; the whole name is given on hover.
    const said = describe(o);
    return { o, i, start, len, said: { ...said, name: said.name.slice(0, nameChars), full: said.name } };
  });
  const segment = ({ o, i, start, len }) => {
    // Cuts between applications, from the first origin's end of the segment.
    let cut = dir > 0 ? start : start + len;
    const cuts = o.applications.slice(0, -1).map((a) => {
      cut += dir * room * a.share;
      return below
        ? `<line class="key__cut" x1="${cut}" x2="${cut}" y1="0" y2="${KEY.bar}"/>`
        : `<line class="key__cut" x1="${barX}" x2="${barX + KEY.bar}" y1="${cut}" y2="${cut}"/>`;
    }).join("");
    // A fill attribute, not a style: a page whose Content-Security-Policy refuses inline styles still colours it.
    const fill = plain ? `class="key__plain" fill="${o.average === null ? "none" : tint(o.average)}"` : `class="origin-${model}--${i}"`;
    const rect = below
      ? `<rect ${fill} x="${start}" y="0" width="${len}" height="${KEY.bar}"/>`
      : `<rect ${fill} x="${barX}" y="${start}" width="${KEY.bar}" height="${len}"/>`;
    return rect + cuts;
  };

  let labels;
  if (below) {
    // Names beneath, centred on their segments: one row if they fit, else every other one drops to a second row.
    const widths = parts.map((p) => Math.max(p.said.name.length, p.said.share.length) * LABEL.char + LABEL.pad);
    const fits = widths.reduce((a, b) => a + b, 0) <= keyBox.width;
    const rows = fits ? [parts.map((_, n) => n)] : [parts.map((_, n) => n).filter((n) => n % 2 === 0), parts.map((_, n) => n).filter((n) => n % 2)];
    const centre = new Map();
    rows.forEach((row, r) => {
      const xs = spread(row.map((n) => parts[n].start + parts[n].len / 2), row.map((n) => widths[n]), keyBox.width);
      row.forEach((n, k) => centre.set(n, { x: xs[k], y: KEY.bar + 22 + r * LABEL.row }));
    });
    const height = KEY.bar + 44 + (rows.length - 1) * LABEL.row;
    svg.style.height = `${height}px`;
    svg.setAttribute("viewBox", `0 0 ${keyBox.width} ${height}`);
    // The name, with its share beneath it.
    labels = (p, n) => `<text class="key__name" x="${centre.get(n).x}" y="${centre.get(n).y}" text-anchor="middle">${esc(p.said.name)}<tspan class="key__share" x="${centre.get(n).x}" dy="18">${p.said.share}</tspan></text>`;
  } else {
    svg.style.height = `${height}px`;
    svg.setAttribute("viewBox", `0 0 ${keyBox.width} ${height}`);
    // Top down, for placing the names beside their segments.
    const order = parts.map((_, n) => n).reverse();
    const line = stacked ? KEY.line + 14 : KEY.line;
    const ys = spread(order.map((n) => parts[n].start + parts[n].len / 2), order.map(() => line), height);
    const centre = new Map(order.map((n, k) => [n, ys[k]]));
    const nameX = mirror ? keyBox.width - KEY.labelX : KEY.labelX;
    const share = (p) => (stacked ? `<tspan class="key__share" x="${nameX}" dy="14">${p.said.share}</tspan>` : ` <tspan class="key__share">${p.said.share}</tspan>`);
    labels = (p, n) => `<text class="key__name" x="${nameX}" y="${centre.get(n) - (stacked ? 7 : 0)}" dominant-baseline="middle" text-anchor="${mirror ? "end" : "start"}">${esc(p.said.name)}${share(p)}</text>`;
  }
  // An origin carrying none of the grade (no scores yet) is named in grey.
  svg.innerHTML = parts.map((p, n) => `<g class="from-${p.i}${p.o.share > 0 ? "" : " is-zero"}" data-origin="${p.i}" tabindex="0" aria-label="${esc(p.said.full)} ${p.said.share}">${segment(p)}${labels(p, n)}</g>`).join("");
}

/** Show the hover label (`tip`, in `holder`) by the pointer, with what is said of an origin. */
export function showTip(tip, holder, e, origin) {
  const said = describe(origin);
  const box = holder.getBoundingClientRect();
  const at = e.clientX !== undefined ? e : e.target.getBoundingClientRect(); // focused from the keyboard: by the label
  tip.innerHTML = `<strong>${esc(said.name)} ${said.share}</strong><br>${said.fine.map(esc).join("<br>")}`;
  tip.style.left = `${(at.clientX ?? at.right) - box.left + 14}px`;
  tip.style.top = `${(at.clientY ?? at.top) - box.top + 14}px`;
  tip.hidden = false;
}

