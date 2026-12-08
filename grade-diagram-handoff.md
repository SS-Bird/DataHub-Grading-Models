# Grade diagram: handoff spec

This file is for an AI coding assistant building the Data Hub grade diagram into another app: a Chrome extension that links to the Data Hub site. It is self-contained. Everything needed to reproduce the diagram so it matches the site is here:
- the data format;
- the calculations;
- the geometry;
- the colours and styles;
- the interactions;
- how the pieces fit together.

Each section names its language. Code blocks are taken from the site's source, trimmed to what this diagram uses. Keep their numbers, formulas and class names as they are: they are what make the diagram look and calculate exactly as the site does.

---

## 1. What to build

Language: none (requirements).

The diagram is the panel from the site's **Simulate a Class** page, for one course, in the **Assessment Type (AT) Model**, the **CO Model**, or both side by side. It is **read only and still**:
- **No timeline.**
- **No editing**: no dragging, no inputs, no weight changes.
- **No animation**: draw each element in its final state at once.

The app fetches a course (JSON, section 3) and draws it. Each model's panel has, left to right:

1. **The side column**, centred text, 7.5rem wide, containing, top to bottom:
   1. the model's name ("Assessment Type Model" or "CO Model");
   2. "Present grade", or "Final grade" if every session has at least one score;
   3. the grade to two decimals, on a chip coloured by its value;
   4. a list of each LO/HC's share of the grade;
   5. a list of each assignment's share of the grade;
   6. in the AT model only, the note "Assignment worth in AT model is preset." (and the assignment list in italics).
2. **The bins** (an SVG): one bin per category, each as wide as its weight. Each bin is filled with a band per score, coloured by the score's value. A bin with no scores is hatched.
3. **Under the bins, the share bar** (HTML): one segment per category, as wide as its bin and lined up with it, showing the category's name and percentage.
4. **The origin key** (an SVG, 6.5rem wide, right of the bins, as tall as them). It's a vertical bar showing where the grade's scores came from:
   - in the AT model, the LO/HCs;
   - in the CO model, the assessment types (classes and assignments).

   Each origin is a segment as long as its share of the grade, in a colour for its average score. Thin white lines split it into its scores, and it's named beside the bar with its share beneath the name.

Interactions, which only read:
- **Pointing at a score band** lights up that score: it stays at full opacity and every other band fades to 0.15.
- **Pointing at (or tabbing to) an origin in the key** lights up that origin's scores and fades the other origins to 0.3. A small dark tooltip by the pointer says what the origin carries (section 9).
- **Pointing at a worth list** shows its heading above it, as a small dark tooltip.

## 2. Constraints that shape the code

Language: none (requirements).

- **Chrome Manifest V3: no remote code.** Don't load any script from a CDN; ship every file with the extension. The site uses D3, but a still diagram doesn't need it: plain DOM and SVG calls are enough, and that is what this spec describes.
- **Strict content security policy.** Extension pages default to `script-src 'self'`, so there can be no inline scripts. Don't write `style="…"` attributes into markup strings either: the site's own pages refuse inline styles. Instead:
  - colour SVG with the `fill` *attribute* (`<rect fill="rgb(…)">`);
  - set any other style through `element.style.x = …` in script, which content security policies allow.
- **Escape all course text.** Names come from fetched data. Use `textContent`, or escape `& < > "` before writing them into any markup string.
- **Isolation.** If the diagram is injected into other sites' pages, draw it in a shadow root with its stylesheet inside, so the host page's CSS can't reach it. Either way, scope every style under `.grade-diagram` (section 11).
- **Fonts.** Use `"Neue Haas Grotesk Text Pro", "Neue Haas Grotesk Display Pro", "Helvetica Neue", Helvetica, Arial, sans-serif`, and load no font files.

## 3. The course data

Language: JSON. This is the input; the app fetches it.

```jsonc
{
  // The semester in order (this order is the scores' arrival order). Each session's `type` is one of the ids in assessmentTypes.
  "sessions": [
    { "id": "c1", "type": "class", "name": "Class 1" },
    { "id": "a1", "type": "a1", "name": "Assignment 1" }
  ],
  // Every score so far, in order. `lo` is the LO/HC it's on (a name listed in an outcome's `los`). `score` is the rubric score, 0–5.
  "scores": [
    { "id": "s1", "session": "c1", "lo": "LO 1", "score": 2 },
    { "id": "s4", "session": "a1", "lo": "LO 1", "score": 3 }
  ],
  // Assessment types.
  //   weight: share of the grade in the AT model (fractions adding up to 1).
  //   multiplier: how many times each of its scores counts in the CO model (1–5).
  //   shortName: the label used in the diagram.
  "assessmentTypes": [
    { "id": "class", "name": "In-Class Scores", "shortName": "Classes", "weight": 0.3, "multiplier": 1 },
    { "id": "a1", "name": "Assignment 1", "shortName": "A1", "weight": 0.7, "multiplier": 2 }
  ],
  // Course Outcomes: each one's share of the grade in the CO model (fractions adding up to 1), and its LO/HCs.
  "outcomes": [
    { "id": "co1", "name": "CO 1", "weight": 0.6, "los": ["LO 1", "LO 2"] },
    { "id": "co2", "name": "CO 2", "weight": 0.4, "los": ["LO 3", "LO 4"] }
  ],
  "groups": [],   // optional, may be empty (unused by this diagram, but the calculations expect the key)
  "loShort": {}   // optional: short names for long LO/HC names, { "long name": "short" }
}
```

Validate before drawing, and show a clear message on failure. Check that:
- every session's `type` is in `assessmentTypes`;
- every score's `session` is in `sessions`;
- every score is a number from 0 to 5;
- every type and outcome has a numeric `weight`;
- every outcome has a `los` array.

Default `groups` to `[]`, `loShort` to `{}`, and each type's `multiplier` to 1.

A score whose `lo` is in no outcome counts in the AT model but not in the CO model. That's expected, not an error.

A full example is in section 13.

## 4. Calculations

Language: JavaScript (ES module, no DOM). This is the site's `js/grading.js`, minus what this diagram doesn't use. Use it as is.

```js
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
export const mean = (xs) => (xs.length ? sum(xs) / xs.length : null);
export const format = (value) => (value === null ? "–" : value.toFixed(2));
export const percent = (weight) => `${Math.round(weight * 100)}%`;

/** Weighted average over parts that have a value; weights are renormalised. */
export function weightedAverage(parts) {
  const valid = parts.filter((p) => p.value !== null && p.weight > 0);
  const totalWeight = sum(valid.map((p) => p.weight));
  return { value: totalWeight ? sum(valid.map((p) => p.value * p.weight)) / totalWeight : null, totalWeight };
}

function withAverage(group, scores) {
  return { ...group, scores, average: mean(scores.map((s) => s.score)) };
}

/** Scores with their assessment type (`source`) and arrival order attached. `key` identifies a score (or a copy). */
export function scoresWithSource(course) {
  const typeOf = new Map(course.sessions.map((s) => [s.id, s.type]));
  return course.scores.map((s, order) => ({ ...s, key: s.id, source: typeOf.get(s.session), order }));
}

/** AT model: each type's average; the grade is their average weighted by the types' weights (types without scores drop out). */
export function assessmentTypeModel(course) {
  const scores = scoresWithSource(course);
  const types = course.assessmentTypes.map((type) => withAverage(type, scores.filter((s) => s.source === type.id)));
  const final = weightedAverage(types.map((t) => ({ value: t.average, weight: t.weight })));
  return { scores, types, final: final.value };
}

/** Repeat each score by its assessment type's multiplier. Copies get keys like "s4-x2" and point back with `copyOf`. */
export function expandScores(course) {
  return scoresWithSource(course).flatMap((score) => {
    const { multiplier } = course.assessmentTypes.find((t) => t.id === score.source);
    return Array.from({ length: multiplier }, (_, i) => ({
      ...score, key: i === 0 ? score.id : `${score.id}-x${i + 1}`, copy: i, copyOf: i === 0 ? null : score.id,
    }));
  });
}

/** CO model: a CO's average is the plain mean of every (copied) score on its LOs; an LO's weight is its share of that. */
export function coModel(course) {
  const expanded = expandScores(course);
  const outcomes = course.outcomes.map((co) => {
    const scores = expanded.filter((s) => co.los.includes(s.lo));
    const los = co.los.map((lo) => {
      const own = scores.filter((s) => s.lo === lo);
      return { ...withAverage({ id: lo, name: lo }, own), weight: scores.length ? (co.weight * own.length) / scores.length : 0 };
    });
    return { ...withAverage(co, scores), los };
  });
  const final = weightedAverage(outcomes.map((o) => ({ value: o.average, weight: o.weight })));
  return { expanded, outcomes, final: final.value };
}
```

The grade is `assessmentTypeModel(course).final` or `coModel(course).final`. It is `null` when there are no scores; show "–".

## 5. Colours

Language: JavaScript. This is the site's `js/palette.js`.

Rubric colours, blended so a value between two scores gets the colour between them:
- `mellowFill` (70% colour) is used for the score bands, the grade chip and the origin key's segments.
- `pastelFill` (32% colour) is used elsewhere on the site, and isn't needed here.

```js
const RUBRIC = ["#676767", "#df2f26", "#f0871e", "#33ab6f", "#0a78bf", "#5b3e97"]; // scores 0–5
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const withWhite = (mix) => RUBRIC.map(rgb).map((c) => c.map((x) => x * mix + 255 * (1 - mix)));
const MELLOW = withWhite(0.7);

function blend(colours, value) {
  const v = Math.min(5, Math.max(0, value));
  const lo = Math.floor(v);
  const hi = Math.min(5, lo + 1);
  const t = v - lo;
  return `rgb(${colours[lo].map((x, i) => Math.round(x + (colours[hi][i] - x) * t)).join(",")})`;
}
export const mellowFill = (value) => blend(MELLOW, value);
```

The CSS (section 11) gives the same mellow colours to bands by class (`mellow--0` … `mellow--5`), as `color-mix(in srgb, var(--rubric-N) 70%, white)`.

## 6. The bins: geometry

Language: JavaScript (pure layout, no DOM). Everything is in **viewBox units**: the bins' SVG has `viewBox="0 0 640 560"`, `width: 100%`, `height: auto`.

The categories ("cats") the bins show:

```js
// AT model: one bin per assessment type, in assessmentTypes order.
const at = assessmentTypeModel(course);
const atCats = at.types.map((t) => ({ id: t.id, name: t.shortName, weight: t.weight, average: t.average, entries: t.scores }));

// CO model: one bin per outcome. Its entries are its LOs' scores (copies included), LO by LO. An LO with no
// scores contributes one empty slot (null), which takes no room in the stack.
const co = coModel(course);
const coCats = co.outcomes.map((o) => ({
  id: o.id, name: o.name, weight: o.weight, average: o.average,
  entries: o.los.flatMap((lo) => (lo.scores.length ? lo.scores : [null])),
}));
```

Layout of the bins. These are the site's numbers for this panel; keep them so the key and the share bar line up.

```js
const AREA = { x: 10, w: 620, top: -14, bottom: 560 };
const TOP = AREA.top + 28;       // 14: top of the bins' walls' inner area
const BASE = AREA.bottom - 2;    // 558: the bins' floor
const BIN_GAP = 10;              // between bins
const WALL = 1.5;                // half a wall's width: bands stop here, so they never cover the walls

/** Bins side by side, each `w * weight / total` wide, minus the gap. */
function placeBins(cats) {
  const total = sum(cats.map((c) => c.weight)) || 1;
  let at = AREA.x;
  return cats.map((c) => {
    const w = (AREA.w / total) * c.weight;
    const box = { x: at + BIN_GAP / 2, w: Math.max(0, w - BIN_GAP) };
    at += w;
    return { c, box };
  });
}

/** A bin's walls: down its left side, along the floor, up its right side (open at the top), starting 12 above TOP. */
const binPath = (x, top, w, bottom) => `M${x},${top}V${bottom}H${x + w}V${top}`;

/**
 * A bin's bands, from the floor up, in arrival order. A bin is always full: its bands share its height. A score and
 * its copies (CO multipliers) are ONE band, `count` times as tall.
 */
function bandsOf(entries, box) {
  const bands = new Map();
  entries.filter(Boolean).forEach((s) => {
    const key = s.copyOf ?? s.key;
    if (bands.has(key)) bands.get(key).count++;
    else bands.set(key, { key, score: s.score, order: s.order, count: 1 });
  });
  const list = [...bands.values()].sort((a, b) => a.order - b.order);
  const inner = { x: box.x + WALL, w: box.w - 2 * WALL };
  const floor = BASE - WALL;
  const unit = (floor - TOP) / Math.max(1, sum(list.map((b) => b.count)));
  let y = floor;
  return list.map((b) => {
    const h = b.count * unit;
    y -= h;
    return { key: b.key, score: b.score, x: inner.x, y, w: inner.w, h }; // a rect: top-left corner, width, height
  });
}
```

What to draw for each placed bin, in this order (layers, back to front):
1. **Area**: `<rect class="area area--open" x={box.x} y={TOP} width={box.w} height={BASE - TOP}>`. If the category has no scores (`average === null`), give it `fill="url(#hatch)"` (section 7).
2. **Walls**: `<path class="bin" d={binPath(box.x, TOP - 12, box.w, BASE)}>`.
3. **Bands**: for each band, `<g class="token token--band mellow--{score}" data-score-id={key}>` holding `<rect x y width height>`, with no corner rounding.

No text is drawn in the bins. The share bar beneath names them.

## 7. Drawing the SVG statically

Language: JavaScript (DOM). This replaces the site's animated D3 renderer, which isn't needed here.

- Create SVG elements with `document.createElementNS("http://www.w3.org/2000/svg", tag)`.
- Put three groups in the bins' SVG, in order: `<g class="layer--rects">`, `<g class="layer--paths">`, `<g class="layer--tokens">`.
- The hatching pattern goes in `<defs>`. Give it an id unique on the page (for example a counter), because two panels can be shown at once:

```html
<pattern id="hatch-1" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)">
  <rect class="hatch__bg" width="8" height="8"/>
  <line class="hatch__line" y2="8"/>
</pattern>
```

Keep a map from each band's `<g>` to its score key (a `data-score-id` attribute is simplest). It's used for the lighting in section 10.

## 8. Shares: worth lists and the share bar

Language: JavaScript, plus HTML built with DOM calls. The functions are the site's `js/shares.js`, and they need `contributions` (section 9).

```js
/** Each assignment's (and the in-class scores') worth: AT, its preset weight; CO, its scores' share of the grade so far. */
export function assignmentShares(model, course) {
  if (model === "co") return contributions("co", course).map((o) => ({ name: o.name, share: o.share }));
  const total = course.assessmentTypes.reduce((s, t) => s + t.weight, 0) || 1;
  return course.assessmentTypes.map((t) => ({ name: t.shortName, share: t.weight / total }));
}

/** Each LO/HC's worth: AT, its scores' shares of their types; CO, its share of its CO (COs without scores don't count). */
export function loShares(model, course) {
  if (model === "at") return contributions("at", course).map((o) => ({ name: o.name, share: o.share }));
  const outcomes = coModel(course).outcomes;
  const scored = outcomes.filter((o) => o.scores.length).reduce((s, o) => s + o.weight, 0) || 1;
  return outcomes.flatMap((o) => o.los.map((lo) => ({ name: course.loShort[lo.id] ?? lo.id, share: lo.weight / scored })));
}
```

**A worth list** is one per kind, in the side column, and is HTML:

```html
<div class="gd-worth">
  <p class="gd-worth-title">Share of the grade from each LO/HC</p>
  <ul class="gd-worth-list">
    <li><span class="gd-worth-name" title="LO 1">LO 1</span><span>42%</span></li>
    <li class="is-zero">…</li>
  </ul>
</div>
```

- The two headings are "Share of the grade from each LO/HC" and "Share of the grade from each assignment".
- Shares are written as `Math.round(share * 100)%`.
- A row with share 0 gets `is-zero`.
- In the AT model, the assignment list and its heading also get `is-preset` (italics).

**The share bar** goes directly under the bins' SVG, in the same column, and is HTML. It's one segment per bin, in bin order:
- The categories are `assessmentTypeModel(course).types` (named by `shortName`) or `coModel(course).outcomes` (named by `name`).
- Each segment is absolutely positioned: `left` is the running total of the shares before it, and `width` is its own share. Shares are `weight / total weight`, as percentages; set both through `element.style`.
- Each segment holds a name span and a percent span (`percent(weight)`).
- Segment classes:
  - alternate `gd-segment--0` and `gd-segment--1`;
  - add `is-empty` if the category has no scores (hatched);
  - add `is-narrow` if its share is under 0.12, which hides its name and keeps its percent.
- The bar's side margins are `1.5625%`, which is 10/640. That makes it line up exactly with the bins, which span x = 10 to 630 of the 640-unit viewBox.

## 9. Origins and the key

Language: JavaScript. This is the site's `js/variants.js` (origins) and `js/origin-key.js` (the key, drawn in **CSS pixels**, not viewBox units).

```js
const byArrival = (a, b) => a.order - b.order || (a.copy ?? 0) - (b.copy ?? 0);

/** Each category's scores (CO: with copies, in arrival order). */
function categoriesOf(model, course) {
  if (model === "at") return assessmentTypeModel(course).types.map((t) => ({ weight: t.weight, scores: t.scores }));
  return coModel(course).outcomes.map((o) => ({ weight: o.weight, scores: o.los.flatMap((lo) => lo.scores).sort(byArrival) }));
}

/** Where scores come from: the other model's way of sorting them. AT: LO/HCs (from outcomes); CO: assessment types. */
export function originsOf(model, course) {
  return model === "at"
    ? course.outcomes.flatMap((o) => o.los).map((lo) => ({ id: lo, name: course.loShort[lo] ?? lo }))
    : course.assessmentTypes.map((t) => ({ id: t.id, name: t.shortName }));
}
const originId = (model, s) => (model === "at" ? s.lo : s.source);

/**
 * Each origin's share of the grade, its applications (each score, with its copies, and that score's share), and its
 * average score. Within a category every score (or copy) counts equally.
 */
export function contributions(model, course) {
  const cats = categoriesOf(model, course);
  const scored = cats.filter((c) => c.scores.length).reduce((s, c) => s + c.weight, 0) || 1;
  const list = originsOf(model, course);
  const index = new Map(list.map((o, i) => [o.id, i]));
  const origins = list.map((o) => ({ ...o, share: 0, applications: [] }));
  const byKey = new Map();
  cats.forEach((c) => c.scores.forEach((s) => {
    const each = c.weight / scored / c.scores.length;
    const key = s.copyOf ?? s.key;
    const origin = origins[index.get(originId(model, s))];
    if (!origin) return; // (AT) a score on an LO/HC that's in no outcome has no origin in the key
    origin.share += each;
    if (byKey.has(key)) byKey.get(key).share += each;
    else {
      const application = { key, share: each, order: s.order, score: s.score };
      byKey.set(key, application);
      origin.applications.push(application);
    }
  }));
  origins.forEach((o) => {
    o.applications.sort((a, b) => a.order - b.order);
    o.average = o.applications.length ? o.applications.reduce((s, a) => s + a.score, 0) / o.applications.length : null;
  });
  return origins;
}
```

**Placing the key.** Draw it whenever the bins' SVG changes size (use a `ResizeObserver`), using the SVG's rendered size:

```js
const box = binsSvg.getBoundingClientRect();
const scale = Math.min(box.width / 640, box.height / 560);
const top = box.height - 560 * scale;            // 0 when the svg's height follows its viewBox
const from = top + 558 * scale;                  // the bins' floor, in px
const to = top + 14 * scale;                     // the top of the bins, in px
drawKey(keySvg, model, course, { from, to, height: box.height });
```

**Drawing the key** (the site's beside-the-bins mode, with each share stacked under its name):

```js
const KEY = { bar: 18, labelX: 28, line: 38, gap: 12 };  // line: 24 + 14, room for a name with its share beneath
const pct1 = (v) => `${(v * 100).toFixed(1)}%`;
const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

/** What's said of an origin: its name and share, and (in the tooltip) its applications and their worth. */
export function describe(o) {
  const worths = o.applications.map((a) => a.share);
  const n = worths.length, lo = Math.min(...worths), hi = Math.max(...worths);
  return {
    name: o.name,
    share: `${Math.round(o.share * 100)}%`,
    fine: !n ? ["No applications yet"] : [
      `${n} application${n === 1 ? "" : "s"}`,
      n === 1 ? `worth ${pct1(hi)}` : `each worth ${pct1(lo)}${hi - lo > 5e-4 ? `–${pct1(hi)}` : ""}, ${pct1(o.share / n)} on average`,
    ],
  };
}

/** Label centres pushed apart so none overlap (each needs `sizes[i]`, centred on it), kept within `length`. */
function spread(ideal, sizes, length) {
  const at = [...ideal];
  at.forEach((v, i) => { at[i] = Math.max(v, i ? at[i - 1] + (sizes[i - 1] + sizes[i]) / 2 : sizes[0] / 2); });
  for (let i = at.length - 1; i >= 0; i--) {
    at[i] = Math.min(at[i], i < at.length - 1 ? at[i + 1] - (sizes[i] + sizes[i + 1]) / 2 : length - sizes[i] / 2);
  }
  return at;
}

/**
 * A vertical bar from `from` (the floor) up to `to`: a segment per origin, bottom up, as long as its share, in its
 * average's mellow colour (no fill without scores), split into its applications by thin white lines; origins parted
 * by 12px gaps. Names (cut to 12 characters) sit right of the bar, the share beneath each. Each origin is a focusable
 * <g data-origin="i"> (i: its place in originsOf), `is-zero` when it carries nothing.
 */
export function drawKey(svg, model, course, { from, to, height }) {
  const width = svg.getBoundingClientRect().width;
  if (!width) return;
  const origins = contributions(model, course);
  const gaps = KEY.gap * Math.max(0, origins.filter((o) => o.share > 0).length - 1);
  const room = Math.max(0, Math.abs(to - from) - gaps);
  let at = from + KEY.gap;
  const parts = origins.map((o, i) => {
    const len = room * o.share;
    if (len > 0) at -= KEY.gap;
    const start = at - len;
    at -= len;
    const said = describe(o);
    return { o, i, start, len, said: { ...said, name: said.name.slice(0, 12), full: said.name } };
  });
  svg.style.height = `${height}px`;
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  const order = parts.map((_, n) => n).reverse(); // top down
  const ys = spread(order.map((n) => parts[n].start + parts[n].len / 2), order.map(() => KEY.line), height);
  const centre = new Map(order.map((n, k) => [n, ys[k]]));
  svg.innerHTML = parts.map((p, n) => {
    let cut = p.start + p.len;
    const cuts = p.o.applications.slice(0, -1).map((a) => {
      cut -= room * a.share;
      return `<line class="key__cut" x1="0" x2="${KEY.bar}" y1="${cut}" y2="${cut}"/>`;
    }).join("");
    const fill = p.o.average === null ? "none" : mellowFill(p.o.average);
    const y = centre.get(n) - 7;
    return `<g class="${p.o.share > 0 ? "" : "is-zero"}" data-origin="${p.i}" tabindex="0" aria-label="${esc(p.said.full)} ${p.said.share}">`
      + `<rect class="key__plain" fill="${fill}" x="0" y="${p.start}" width="${KEY.bar}" height="${p.len}"/>${cuts}`
      + `<text class="key__name" x="${KEY.labelX}" y="${y}" dominant-baseline="middle">${esc(p.said.name)}`
      + `<tspan class="key__share" x="${KEY.labelX}" dy="14">${p.said.share}</tspan></text></g>`;
  }).join("");
}

/** The tooltip (`tip`, a <p class="key-tip">, absolutely placed in `holder`) by the pointer, saying what an origin carries. */
export function showTip(tip, holder, event, origin) {
  const said = describe(origin);
  const box = holder.getBoundingClientRect();
  const at = event.clientX !== undefined ? event : event.target.getBoundingClientRect(); // keyboard focus: by the label
  tip.innerHTML = `<strong>${esc(said.name)} ${said.share}</strong><br>${said.fine.map(esc).join("<br>")}`;
  tip.style.left = `${(at.clientX ?? at.right) - box.left + 14}px`;
  tip.style.top = `${(at.clientY ?? at.top) - box.top + 14}px`;
  tip.hidden = false;
}
```

## 10. Lighting up

Language: JavaScript (DOM events). Keep `lit` per panel: `null`, `{ score: id }` or `{ origin: i }`.

- **Which scores are lit:**
  - for `{ score }`, just that id;
  - for `{ origin: i }`, every score whose origin is `originsOf(model, course)[i].id`. In the AT model that's the score's `lo`; in the CO model it's its session's `type`.
- **Bins.** Toggle `is-lighting` on the bins' SVG while anything is lit, and `is-lit` on each band `<g>` whose score is lit. A copy's band is its original's: bands are keyed by `copyOf ?? key`.
- **Key.** Toggle `is-lighting` on the key's SVG while an origin is lit, and `is-lit` on the `[data-origin]` group that's lit.
- **Events:**
  - `pointerover` on the bins' SVG sets `{ score }` from the band under the pointer, or `null` off a band;
  - `pointerleave` sets `null`;
  - `pointermove` and `focusin` on the key set `{ origin }` and show the tooltip;
  - `pointerleave` and `focusout` hide the tooltip and set `null`.
- **Redraws.** Re-apply the lighting after the key is redrawn.

## 11. Styles

Language: CSS. These are the site's own rules, scoped to `.grade-diagram` (the element you draw into). Use them as they are.

```css
.grade-diagram {
  --mu-white: #ffffff; --mu-cream: #faf6f0; --mu-light-grey: #bfbfbf; --mu-grey: #595959; --mu-near-black: #222222;
  --rubric-0: #676767; --rubric-1: #df2f26; --rubric-2: #f0871e; --rubric-3: #33ab6f; --rubric-4: #0a78bf; --rubric-5: #5b3e97;
  --color-bg: var(--mu-cream); --color-ink: var(--mu-near-black); --color-muted: var(--mu-grey); --color-box: #e6e1d9;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 30rem), 1fr)); /* two panels side by side when they fit */
  gap: 2.5rem;
  color: var(--color-ink);
  font-family: "Neue Haas Grotesk Text Pro", "Neue Haas Grotesk Display Pro", "Helvetica Neue", Helvetica, Arial, sans-serif;
  font-size: 16px;
  line-height: 1.5;
}
.grade-diagram *, .grade-diagram *::before, .grade-diagram *::after { box-sizing: border-box; }

/* A panel: the side column, then the figure (bins + share bar, key) */
.grade-diagram .gd-panel { display: grid; grid-template-columns: 7.5rem minmax(0, 1fr); gap: 1.5rem; align-items: start; min-width: 0; }
.grade-diagram .gd-side { align-self: center; text-align: center; }
.grade-diagram .gd-side p { margin: 0; }
.grade-diagram .gd-name { margin-bottom: 0.75rem !important; font-weight: 700; font-size: 1.05rem; line-height: 1.25; }
.grade-diagram .gd-label { font-size: 0.75rem; color: var(--color-muted); }
.grade-diagram .gd-grade { margin-top: 0.3rem !important; padding: 0.3rem 0.2rem; border-radius: 6px; font-size: 1.6rem; font-weight: 700; font-variant-numeric: tabular-nums; }
/* (the chip's background is mellowFill(grade), set with element.style.background) */

.grade-diagram .gd-worth { position: relative; margin-top: 1rem; }
.grade-diagram .gd-worth-title {
  position: absolute; bottom: 100%; left: 0; right: 0; margin: 0 0 0.3rem !important; padding: 0.25rem 0.4rem;
  border-radius: 6px; background: var(--color-ink); color: var(--color-bg); font-size: 0.75rem; line-height: 1.3;
  opacity: 0; pointer-events: none;
}
.grade-diagram .gd-worth:hover .gd-worth-title { opacity: 1; }
.grade-diagram .gd-worth-list { margin: 0.3rem 0 0; padding: 0; list-style: none; font-size: 0.75rem; line-height: 1.5; text-align: left; }
.grade-diagram .gd-worth-list li { display: flex; justify-content: space-between; gap: 0.4rem; }
.grade-diagram .gd-worth-name { min-width: 0; overflow: hidden; white-space: nowrap; }
.grade-diagram .gd-worth-list .is-zero { color: var(--color-muted); }
.grade-diagram .is-preset { font-style: italic; }
.grade-diagram .gd-fine { margin-top: 0.3rem !important; color: var(--color-muted); font-size: 0.7rem; font-style: italic; line-height: 1.3; text-align: left; }

.grade-diagram .gd-figure { position: relative; display: flex; gap: 0.5rem; min-width: 0; }
.grade-diagram .gd-bins { flex: 1; min-width: 0; }
.grade-diagram .gd-diagram { display: block; width: 100%; height: auto; overflow: visible; }
.grade-diagram .gd-key { flex: none; width: 6.5rem; }
.grade-diagram .gd-key svg { display: block; width: 100%; overflow: visible; }

/* The share bar beneath the bins (lined up with them: they span 620 of 640 units, from 10) */
.grade-diagram .gd-shares { position: relative; height: 2.2rem; margin: 0.3rem 1.5625% 0; border-radius: 10px; overflow: hidden; }
.grade-diagram .gd-segment {
  position: absolute; top: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  overflow: hidden; font-size: 0.72rem; line-height: 1.2; text-align: center;
}
.grade-diagram .gd-segment span { max-width: 100%; overflow: hidden; white-space: nowrap; text-overflow: clip; }
.grade-diagram .gd-segment-percent { font-weight: 700; font-variant-numeric: tabular-nums; }
.grade-diagram .gd-segment--0 { background: var(--mu-light-grey); color: var(--color-ink); }
.grade-diagram .gd-segment--1 { background: var(--mu-grey); color: var(--mu-white); }
.grade-diagram .gd-segment.is-empty {
  background-color: var(--color-box);
  background-image: repeating-linear-gradient(45deg, transparent 0 6px, rgb(0 0 0 / 0.07) 6px 9px);
  color: var(--color-ink);
}
.grade-diagram .gd-segment.is-narrow .gd-segment-name { display: none; }

/* The bins */
.grade-diagram .area--open { fill: none; }
.grade-diagram .bin { fill: none; stroke: var(--color-ink); stroke-width: 3; stroke-linejoin: round; stroke-linecap: round; }
.grade-diagram .hatch__bg { fill: var(--color-box); opacity: 0.5; }
.grade-diagram .hatch__line { stroke: var(--mu-light-grey); stroke-width: 3; opacity: 0.4; }
.grade-diagram .token rect { stroke: var(--mu-white); stroke-width: 0.6; }
.grade-diagram .mellow--0 rect { fill: color-mix(in srgb, var(--rubric-0) 70%, white); }
.grade-diagram .mellow--1 rect { fill: color-mix(in srgb, var(--rubric-1) 70%, white); }
.grade-diagram .mellow--2 rect { fill: color-mix(in srgb, var(--rubric-2) 70%, white); }
.grade-diagram .mellow--3 rect { fill: color-mix(in srgb, var(--rubric-3) 70%, white); }
.grade-diagram .mellow--4 rect { fill: color-mix(in srgb, var(--rubric-4) 70%, white); }
.grade-diagram .mellow--5 rect { fill: color-mix(in srgb, var(--rubric-5) 70%, white); }

/* The key */
.grade-diagram .origin-key g { cursor: default; outline: none; }
.grade-diagram .key__cut { stroke: var(--mu-white); stroke-width: 0.8; }
.grade-diagram .key__plain { stroke: none; }
.grade-diagram .key__name { font-size: 12px; font-weight: 700; fill: var(--color-ink); }
.grade-diagram .key__share { font-weight: 400; }
.grade-diagram .is-zero .key__name { fill: var(--color-muted); font-weight: 400; }
.grade-diagram .key-tip {
  position: absolute; z-index: 2; margin: 0; padding: 0.25rem 0.55rem; border-radius: 6px;
  background: var(--color-ink); color: var(--color-bg); font-size: 0.8rem; line-height: 1.35; white-space: nowrap; pointer-events: none;
}
.grade-diagram .key-tip[hidden] { display: none; }

/* Lighting up: the only motion is this quick fade */
.grade-diagram .is-lighting .token, .grade-diagram .origin-key g { transition: opacity 150ms; }
.grade-diagram .is-lighting .token:not(.is-lit) { opacity: 0.15; }
.grade-diagram .origin-key.is-lighting g:not(.is-lit) { opacity: 0.3; }

@media (max-width: 36rem) { .grade-diagram .gd-panel { grid-template-columns: minmax(0, 1fr); } }
```

## 12. How the pieces fit together

Language: HTML (the structure of each panel), then the order of work in prose.

```html
<div class="grade-diagram">                              <!-- the container; a panel per model, AT first -->
  <section class="gd-panel" data-model="at" aria-label="Assessment Type Model">
    <div class="gd-side">
      <p class="gd-name">Assessment Type Model</p>
      <p class="gd-label">Present grade</p>              <!-- "Final grade" when every session has a score -->
      <p class="gd-grade">3.00</p>                       <!-- format(grade); background mellowFill(grade) -->
      <div class="gd-worth">…LO/HC shares…</div>
      <div class="gd-worth">…assignment shares (is-preset in AT)…</div>
      <p class="gd-fine">Assignment worth in AT model is preset.</p>   <!-- AT only -->
    </div>
    <div class="gd-figure">                               <!-- position: relative, for the tooltip -->
      <div class="gd-bins">
        <svg class="gd-diagram" viewBox="0 0 640 560" role="img" aria-label="Assessment Type Model filled with the course's scores">…</svg>
        <div class="gd-shares" role="list" aria-label="Each category's share of the grade">…segments…</div>
      </div>
      <div class="gd-key"><svg class="origin-key" role="img" aria-label="Each origin's share of the grade: point at one to light up its scores"></svg></div>
      <p class="key-tip" hidden></p>
    </div>
  </section>
  <section class="gd-panel" data-model="co" aria-label="CO Model">…the same…</section>
</div>
```

For each model, in this order:

1. **Validate the course** (section 3) and fill in its defaults.
2. **Calculate** (section 4): the model's result and its grade.
3. **Build the side column**: the name, the label, the grade chip, and the two worth lists (section 8).
4. **Build the bins' SVG** (sections 6 and 7) from the model's categories.
5. **Build the share bar** under it (section 8), using the same categories in the same order.
6. **Draw the key** (section 9). Redraw it whenever the bins' SVG changes size, because the key is in pixels and the bins are in viewBox units.
7. **Wire the lighting** (section 10).

Rules that keep the pieces lined up:
- **One course object, one order.** Bins, share-bar segments, the key's origins and the worth lists are all in the course's own order (`assessmentTypes`, `outcomes`, `los`), and scores are in arrival order. Don't sort anything else.
- **Bins and share bar.** Both divide the same width by the same weights. Don't add padding to `.gd-bins`, or the bar's 1.5625% margins stop matching the bins' 10-unit inset.
- **Key and bins.** The key runs from the bins' floor (558) to their top (14), converted to pixels with the SVG's rendered scale. Its segments are ordered bottom up like the bands.
- **Copies.** A CO-multiplied score is one band, `count` times as tall, and one application in the key, keyed by `copyOf ?? key`. Lighting must use the same key.
- **Model words.** The site always says "Assessment Type Model" and "CO Model", and "LO/HC" for outcomes.

## 13. Example course and expected results

Language: JSON (the input), then the expected outputs to check an implementation against.

This is the site's "Typical Scores Mid-Semester" example: 18 sessions, six scores so far.

```json
{
  "code": "LA111",
  "sessions": [
    { "id": "c1", "type": "class", "name": "Class 1" }, { "id": "c2", "type": "class", "name": "Class 2" },
    { "id": "c3", "type": "class", "name": "Class 3" }, { "id": "a1", "type": "a1", "name": "Assignment 1" },
    { "id": "c4", "type": "class", "name": "Class 4" }, { "id": "c5", "type": "class", "name": "Class 5" },
    { "id": "c6", "type": "class", "name": "Class 6" }, { "id": "c7", "type": "class", "name": "Class 7" },
    { "id": "c8", "type": "class", "name": "Class 8" }, { "id": "c9", "type": "class", "name": "Class 9" },
    { "id": "a2", "type": "a2", "name": "Assignment 2" }, { "id": "c10", "type": "class", "name": "Class 10" },
    { "id": "c11", "type": "class", "name": "Class 11" }, { "id": "c12", "type": "class", "name": "Class 12" },
    { "id": "c13", "type": "class", "name": "Class 13" }, { "id": "c14", "type": "class", "name": "Class 14" },
    { "id": "c15", "type": "class", "name": "Class 15" }, { "id": "a3", "type": "a3", "name": "Assignment 3" }
  ],
  "scores": [
    { "id": "s1", "session": "c1", "lo": "LO 1", "score": 2 },
    { "id": "s2", "session": "c2", "lo": "LO 3", "score": 4 },
    { "id": "s3", "session": "c3", "lo": "LO 1", "score": 2 },
    { "id": "s4", "session": "a1", "lo": "LO 1", "score": 3 },
    { "id": "s5", "session": "a1", "lo": "LO 3", "score": 4 },
    { "id": "s6", "session": "a1", "lo": "LO 4", "score": 4 }
  ],
  "assessmentTypes": [
    { "id": "class", "name": "In-Class Scores", "shortName": "Classes", "weight": 0.3, "multiplier": 1 },
    { "id": "a1", "name": "Assignment 1", "shortName": "A1", "weight": 0.15, "multiplier": 2 },
    { "id": "a2", "name": "Assignment 2", "shortName": "A2", "weight": 0.25, "multiplier": 3 },
    { "id": "a3", "name": "Assignment 3", "shortName": "A3", "weight": 0.3, "multiplier": 4 }
  ],
  "groups": [
    { "id": "in-class", "name": "In-Class", "types": ["class"] },
    { "id": "assignments", "name": "Assignments", "types": ["a1", "a2", "a3"] }
  ],
  "outcomes": [
    { "id": "expression", "name": "CO 1", "weight": 0.6, "los": ["LO 1", "LO 2"] },
    { "id": "grammar", "name": "CO 2", "weight": 0.4, "los": ["LO 3", "LO 4"] }
  ],
  "loShort": {}
}
```

Check an implementation against these:
- **AT model.** The grade is **3.00** ("Present grade", since sessions without scores remain). There are four bins:
  - Classes holds 3 bands: 2, 4, 2.
  - A1 holds 3 bands: 3, 4, 4.
  - A2 and A3 are hatched and empty.

  The share bar reads Classes 30%, A1 15%, A2 25%, A3 30%.
- **CO model.** The grade is **3.10**. There are two bins:
  - CO 1 (60%) holds bands 2, 2, then 3, which is twice as tall. LO 2 has no scores, so it adds nothing.
  - CO 2 (40%) holds 4, then 4 and 4, each twice as tall.

  The key lists Classes, A1, A2 and A3. A2 and A3 carry 0% and are named in grey.
