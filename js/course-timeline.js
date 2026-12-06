// A loaded course's semester so far, read only (the Faculty Overview). Over each class, its median score (a dot in its
// rubric colour) and average score (a black bar jutting from it, with a cross bar at its end), at heights for their values on a scale of 1 to 4. Across the semester, a
// faint line through the medians, in steps, and one through the averages, fluid, the space between them in the
// rubric's pastel colours. Pointing at a class, or at an LO/HC in an assignment's card, shows a histogram of its
// scores. Assignments hang below as cards, each joined to its place on the line, where it was due (one without a date
// that can be read isn't joined, and its card goes at the end): a small table of the LO/HCs applied in it (LOs, then
// HCs, then anything else), with the share of its students scored on each and that LO/HC's average and median score,
// on their rubric colour (and, with `multipliers`, how many times its scores count in the CO model). Assignments still
// to come (`future`) are dashed cards with only their name. The cards sit side by side, as near their place on the
// line as they fit. Pointing at, focusing or clicking a session calls `onSelect(session)`, if given.

import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm";
import { KINDS, outcomeKind, shortOutcome } from "./outcomes.js";
import { pastelFill, rubricFill } from "./palette.js";

const W = 1000;
const START = 120; // after the "In class" / "Assignments" labels
const END = 20;
const STEM = 12; // from the line to a score of 1
const PLOT = 130; // from 1 to 4
const DOT = 4; // a median's radius
const TEE = 5; // half the width of the cross bar at the end of an average's bar
const MARGIN = 14;
const CARD = { drop: 34, head: 38, row: 15, pad: 8, max: 300, gap: 12 }; // drop: from the line to the cards' tops
const COLS = [{ key: "share", label: "applied", w: 38 }, { key: "average", label: "avg", w: 30 }, { key: "median", label: "med.", w: 28 }];
const CHAR = 5.6; // a character's width in a card's rows

const sum = (xs) => xs.reduce((a, b) => a + b, 0);

export function drawCourseTimeline(svg, sessions, { multipliers = false, onSelect = () => {} } = {}) {
  const root = d3.select(svg);
  root.selectAll("*").remove();

  // The classes share the line evenly; an assignment joins it between the classes either side of it (several due
  // between the same two classes, at the same place), but one without a date that can be read, whose card goes at the end.
  const classCount = sessions.filter((s) => s.kind === "class").length;
  const step = (W - END - 20 - START) / Math.max(1, classCount);
  let before = 0; // classes so far
  const xs = sessions.map((s) => {
    if (s.kind === "class") return START + (before++ + 0.5) * step;
    return s.undated ? W - END : START + before * step;
  });
  const assignments = sessions.map((s, i) => ({ s, x: xs[i] })).filter(({ s }) => s.kind === "assignment")
    .sort((a, b) => Boolean(a.s.undated) - Boolean(b.s.undated));
  const cards = placeCards(assignments);

  const classes = sessions.map((s, i) => ({ s, x: xs[i] })).filter(({ s }) => s.kind === "class");
  const above = STEM + PLOT + MARGIN + 14; // room for the class numbers over the scores
  const tallest = Math.max(0, ...cards.map((c) => c.h));
  const below = assignments.length ? CARD.drop + tallest + MARGIN : 40;
  const axis = above;
  const height = above + below;
  root.attr("viewBox", `0 0 ${W} ${height}`);

  root.append("line").attr("class", "tl-axis").attr("x1", 20).attr("x2", W - END).attr("y1", axis).attr("y2", axis);
  [{ text: "In class", y: axis - 22 }, { text: "Assignments", y: axis + 24 }].forEach(({ text, y }) =>
    root.append("text").attr("class", "tl-side-label").attr("x", 22).attr("y", y).text(text));

  const selectable = (g, session) => {
    const name = sessionName(session);
    g.attr("tabindex", 0).attr("role", "button")
      .attr("aria-label", `${name}: ${session.outcomes.length} LO/HC${session.outcomes.length === 1 ? "" : "s"} scored${session.kind === "class" && session.median !== null ? `, median ${formatMedian(session.median)}, average ${session.average.toFixed(2)}` : ""}. Show them`)
      .on("pointerenter focus click", () => {
        root.selectAll(".course-session").classed("is-selected", false);
        g.classed("is-selected", true);
        onSelect(session);
      });
  };

  // Heights for scores, always from 1 to 4 (a score beyond those at the edge).
  const y = d3.scaleLinear().domain([1, 4]).range([axis - STEM, axis - STEM - PLOT]).clamp(true);
  const top = axis - STEM - PLOT;

  const ticks = root.append("g").attr("class", "course-ticks");
  d3.range(1, 5).forEach((v) => ticks.append("text").attr("x", START - 8).attr("y", y(v)).text(v));
  const key = root.append("g").attr("class", "course-key").attr("transform", `translate(22,${top + 6})`);
  key.append("circle").attr("class", "course-median").attr("r", DOT).attr("cx", TEE).attr("cy", 16).attr("fill", rubricFill(3));
  key.append("path").attr("class", "course-average").attr("d", `M${TEE},16V0M0,0H${2 * TEE}`);
  key.append("text").attr("x", 2 * TEE + 8).text("average");
  key.append("text").attr("x", 2 * TEE + 8).attr("y", 16).text("median");

  // The lines across the semester, under the classes, through the classes graded (over the rest): the
  // medians' in steps, level across each class and straight up or down halfway between two, so each class sits in the
  // middle of a bar; the averages' fluid. Both run on, level, half a session past the first and last class. Between them, the
  // rubric's pastel colours at each height, as if cut out of a rainbow behind.
  const scored = (k) => {
    const points = classes.filter(({ s }) => graded(s)).map(({ s, x }) => [x, y(s[k])]);
    return points.length ? [[points[0][0] - step / 2, points[0][1]], ...points, [points.at(-1)[0] + step / 2, points.at(-1)[1]]] : [];
  };
  const medians = scored("median");
  const averages = scored("average");
  if (medians.length) {
    const gradient = root.append("defs").append("linearGradient").attr("id", "course-rainbow")
      .attr("gradientUnits", "userSpaceOnUse").attr("x1", 0).attr("x2", 0).attr("y1", y(1)).attr("y2", y(4));
    d3.range(1, 4.01, 0.25).forEach((v) => gradient.append("stop").attr("offset", (v - 1) / 3).attr("stop-color", pastelFill(v)));
    // Each line closed down to the axis, the two together filled even-odd: what's left is the space between them.
    const last = medians[medians.length - 1][0];
    const down = `L${last},${axis}L${medians[0][0]},${axis}Z`;
    root.append("path").attr("class", "course-rainbow").attr("fill", "url(#course-rainbow)").attr("fill-rule", "evenodd")
      .attr("d", d3.line().curve(d3.curveStep)(medians) + down + d3.line().curve(d3.curveMonotoneX)(averages) + down);
  }
  root.append("path").attr("class", "course-trend course-trend--median").attr("d", d3.line().curve(d3.curveStep)(medians));
  root.append("path").attr("class", "course-trend course-trend--average").attr("d", d3.line().curve(d3.curveMonotoneX)(averages));

  // A card of what's pointed at (histograms of its scores), over everything else (in a layer added last, below).
  let hist = null;
  const hideHistogram = () => hist?.selectAll("*").remove();
  const showHistogram = (content, { left, right, y: at }) => {
    hideHistogram();
    const box = drawPopup(hist, content);
    const x = right + 8 + box.w <= W - 4 ? right + 8 : Math.max(4, left - 8 - box.w);
    hist.attr("transform", `translate(${x},${Math.max(4, Math.min(at, height - box.h - 4))})`);
  };

  classes.forEach(({ s: session, x }) => {
    const g = root.append("g").attr("class", "session course-session").attr("transform", `translate(${x},0)`);
    selectable(g, session);
    // Its card: the class, then a histogram for each LO/HC scored in it (most scored first), then what was graded. A
    // class not graded, or graded for too few of the section to show, says so.
    const content = {
      heading: sessionName(session),
      lead: session.median === null ? "Ungraded"
        : !graded(session) ? `Only ${Math.round(session.scoredShare * 100)}% of the class was graded` : "",
      sections: session.uses.filter((use) => use.median !== null).sort((a, b) => b.count - a.count).map(useSection),
      notes: session.types.length ? [`Graded: ${session.types.map(typeName).join(", ")}`] : [],
    };
    g.on("pointerenter.hist focus.hist", () => showHistogram(content, { left: x - step / 2, right: x + step / 2, y: top - 10 }))
      .on("pointerleave.hist blur.hist", hideHistogram);
    g.append("rect").attr("class", "tl-hit").attr("x", -step / 2).attr("y", top - 12).attr("width", step).attr("height", axis - top + 12);
    const { median, average } = session;
    // A class not graded (or for too few) has just a short stem; one graded, a dot at its median in the median's
    // rubric colour, and a black bar jutting from it to its average, ending in a cross bar (a T).
    if (!graded(session)) g.append("line").attr("class", "tl-stem").attr("y1", axis).attr("y2", axis - STEM);
    else {
      const tee = Math.min(TEE, step / 3);
      g.append("path").attr("class", "course-average").attr("d", `M0,${y(median)}V${y(average)}M${-tee},${y(average)}H${tee}`);
      g.append("circle").attr("class", "course-median").attr("r", DOT).attr("cy", y(median)).attr("fill", rubricFill(median));
    }
  });

  // Each card's line from its place on the line down, across and into the top of its card: in a layer of their own,
  // under the cards, the lines to assignments still to come beneath the rest, so where they overlap the black shows.
  const leaders = root.append("g").attr("class", "course-leaders");
  [...cards].filter(({ s }) => !s.undated).sort((a, b) => Boolean(b.s.future) - Boolean(a.s.future)).forEach(({ s, x, left, w }) => leaders.append("path")
    .attr("class", `course-leader${s.future ? " is-future" : ""}`)
    .attr("d", `M${x},${axis}V${axis + CARD.drop / 2}H${left + w / 2}V${axis + CARD.drop}`));

  cards.forEach(({ s: session, left, w, h }) => {
    const g = root.append("g").attr("class", `course-session course-card${session.future ? " is-future" : ""}`);
    selectable(g, session);
    const top = axis + CARD.drop;
    // A card whose LO/HC names are cut off is drawn twice: as it fits, and wide enough for them (leftwards, if it would
    // run off the end). Pointed at, the wide one shows instead (css/styles.css), over its neighbours.
    const longest = Math.max(0, ...session.uses.map((use) => shortOutcome(use.name).length));
    const full = Math.ceil(16 + sum(COLS.map((c) => c.w)) + 6 + longest * CHAR);
    drawCard(g.append("g").attr("class", "course-card__fit"), session, left, w);
    if (!session.future && full > w) {
      g.classed("can-widen", true);
      drawCard(g.append("g").attr("class", "course-card__wide"), session, Math.max(4, Math.min(left, W - 4 - full)), Math.min(full, W - 8));
      // In front of the other cards (but beneath the histograms): moved once, so the pointer isn't lost.
      g.on("pointerenter.widen", () => {
        if (g.node().nextSibling !== hist.node()) root.node().insertBefore(g.node(), hist.node());
      });
    }

    function drawCard(g, session, left, w) {
      g.append("rect").attr("class", "tl-card").attr("x", left).attr("y", top).attr("width", w).attr("height", h).attr("rx", 8);
      const card = g.append("g").attr("class", "course-card__body").attr("transform", `translate(${left},${top})`);
      // "A1  median [4]", and the multiplier at the right; an assignment still to come has only its name.
      card.append("text").attr("class", "course-card__title").attr("x", 8).attr("y", 13).text(session.short);
      if (multipliers) card.append("text").attr("class", "course-card__title course-card__title--end").attr("x", w - 8).attr("y", 13).text(`×${session.multiplier}`);
      // No <title> tooltips here: the browser's would cover the histograms after a moment.
      if (session.future) {
        card.append("text").attr("class", "course-card__head course-card__head--start").attr("x", 8).attr("y", 31).text("to come");
        return;
      }
      const medianAt = 8 + session.short.length * 8 + 8;
      card.append("text").attr("class", "course-card__head course-card__head--start").attr("x", medianAt).attr("y", 13).text("median");
      highlighted(card, formatMedian(session.median), session.median, medianAt + 40 + 26, 13, 26);

      // Column headings, then the LOs, the HCs and anything else, each under its own heading, the most applied first.
      const colRight = Object.fromEntries(COLS.map((col, k) => [col.key, w - 8 - sum(COLS.slice(k + 1).map((c) => c.w))]));
      COLS.forEach((col) => card.append("text").attr("class", "course-card__head").attr("x", colRight[col.key]).attr("y", 30).text(col.label));
      const nameRoom = w - 16 - sum(COLS.map((c) => c.w));
      cardRows(session).forEach((row, j) => {
        const y = CARD.head + CARD.row * j + CARD.row / 2;
        if (row.heading) {
          card.append("text").attr("class", "course-card__group").attr("x", 8).attr("y", y + 1).text(row.heading);
          return;
        }
        const { use } = row;
        card.append("text").attr("class", "course-card__name").attr("x", 14).attr("y", y).text(clip(shortOutcome(use.name), nameRoom - 6));
        card.append("text").attr("class", "course-card__value").attr("x", colRight.share).attr("y", y).text(use.share === null ? "–" : `${Math.round(use.share * 100)}%`);
        highlighted(card, use.average === null ? "–" : use.average.toFixed(2), use.average, colRight.average, y, COLS[1].w - 3);
        highlighted(card, formatMedian(use.median), use.median, colRight.median, y, COLS[2].w - 3);
        // Pointing at a row shows its scores' histogram beside the card.
        card.append("rect").attr("class", "course-row-hit").attr("x", 4).attr("y", y - CARD.row / 2).attr("width", w - 8).attr("height", CARD.row)
          .on("pointerenter", () => showHistogram({ sections: use.median === null ? [] : [useSection(use)], lead: use.median === null ? "No scores" : "" }, { left, right: left + w, y: top + y - 20 }))
          .on("pointerleave", hideHistogram);
      });
    }
  });

  hist = root.append("g").attr("class", "course-hist");
}

const HIST = { w: 180, pad: 8, line: 13, bars: 54, gap: 4 };

/** An assessment type as Forum names it ("preclass_assignment"), written out ("Preclass assignment"). */
const typeName = (type) => {
  const words = type.replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** A class is graded (shown on the line) once a quarter of the section has a score in it. */
const GRADED_SHARE = 0.25;
const graded = (session) => session.median !== null && (session.scoredShare ?? 1) >= GRADED_SHARE;

/** An LO/HC's part of a card: its name, its histogram, and its median and average. */
const useSection = (use) => ({
  title: shortOutcome(use.name),
  counts: use.histogram,
  notes: [`Median ${formatMedian(use.median)} · average ${use.average.toFixed(2)}`],
});

/**
 * Into `g`: a card with `heading` (bold) and `lead` (if any), then each of `sections` ({ title, counts, notes }): its
 * title (wrapped, at most two lines) over a bar for each score, 0 to 5, as tall as its count, on the score's rubric
 * colour, its count over it and the score under it, then its notes; then the card's own `notes`. Returns its size.
 */
function drawPopup(g, { heading = "", lead = "", sections = [], notes = [] }) {
  const chars = Math.floor((HIST.w - 2 * HIST.pad) / CHAR);
  let y = HIST.pad;
  const line = (cls, text) => {
    g.append("text").attr("class", cls).attr("x", HIST.pad).attr("y", y + HIST.line / 2).text(text);
    y += HIST.line;
  };
  const card = g.append("rect").attr("class", "course-hist__card").attr("width", HIST.w).attr("rx", 6);
  if (heading) wrap(heading, chars, 2).forEach((t) => line("course-hist__heading", t));
  if (lead) wrap(lead, chars, 2).forEach((t) => line("course-hist__note", t));
  const bw = (HIST.w - 2 * HIST.pad - HIST.gap * 5) / 6;
  sections.forEach(({ title, counts, notes: below }, k) => {
    if (k || heading || lead) y += 6;
    wrap(title, chars, 2).forEach((t) => line("course-hist__title", t));
    y += 16;
    const most = Math.max(1, ...counts);
    const base = y + HIST.bars;
    counts.forEach((count, v) => {
      const x = HIST.pad + v * (bw + HIST.gap);
      const bh = (count / most) * HIST.bars;
      g.append("rect").attr("class", "course-hist__bar").attr("x", x).attr("y", base - bh).attr("width", bw).attr("height", bh)
        .style("fill", `var(--rubric-${v})`);
      if (count) g.append("text").attr("class", "course-hist__count").attr("x", x + bw / 2).attr("y", base - bh - 7).text(count);
      g.append("text").attr("class", "course-hist__score").attr("x", x + bw / 2).attr("y", base + 9).text(v);
    });
    y = base + 18;
    below.forEach((t) => line("course-hist__note", clip(t, HIST.w - 2 * HIST.pad)));
  });
  if (notes.length) y += 4;
  notes.forEach((t) => wrap(t, chars, 3).forEach((part) => line("course-hist__note", part)));
  const h = y + HIST.pad / 2;
  card.attr("height", h);
  return { w: HIST.w, h };
}

/** `text` in lines of at most `chars` characters, broken between words, at most `most` lines (the last cut short with an ellipsis). */
function wrap(text, chars, most) {
  const lines = [];
  for (const word of text.split(/\s+/)) {
    const last = lines.length - 1;
    if (last >= 0 && (lines[last] + " " + word).length <= chars) lines[last] += ` ${word}`;
    else lines.push(word);
  }
  if (lines.length > most) {
    lines.length = most;
    lines[most - 1] = `${lines[most - 1].slice(0, chars - 1)}…`;
  }
  return lines.map((line) => (line.length > chars ? `${line.slice(0, chars - 1)}…` : line));
}

/** A session's LO/HCs as card rows, grouped by kind: a { heading } row, then a { use } row for each, most applied first. */
function cardRows(session) {
  return KINDS.flatMap(({ kind, name }) => {
    const uses = session.uses.filter((u) => outcomeKind(u.name) === kind)
      .sort((a, b) => (b.share ?? 0) - (a.share ?? 0) || b.count - a.count);
    return uses.length ? [{ heading: name }, ...uses.map((use) => ({ use }))] : [];
  });
}

/** A value written right-aligned at `right`, on a chip of its rubric colour (`w` wide) when it has one. */
function highlighted(parent, text, value, right, y, w) {
  if (value !== null) parent.append("rect").attr("class", "course-chip").attr("x", right - w + 3).attr("y", y - 6.5)
    .attr("width", w).attr("height", 13).attr("rx", 3).attr("fill", pastelFill(value));
  parent.append("text").attr("class", "course-card__value").attr("x", right).attr("y", y).text(text);
}

/** A name cut to fit `room`, with an ellipsis if it was cut. */
function clip(name, room) {
  const chars = Math.max(4, Math.floor(room / CHAR));
  return name.length > chars ? `${name.slice(0, chars - 1)}…` : name;
}

/**
 * Each assignment's card ({ s, x, left, w, h }): as wide as there's room for (all the same width), centred under its
 * place on the line where it can be, pushed along so the cards don't overlap and stay within the timeline.
 */
function placeCards(assignments) {
  const n = assignments.length;
  if (!n) return [];
  const span = { from: 20, to: W - END };
  const w = Math.min(CARD.max, (span.to - span.from - CARD.gap * (n - 1)) / n);
  const lefts = assignments.map(({ x }) => x - w / 2);
  // Left to right, nothing overlaps the card before it; then right to left, nothing runs off the end.
  lefts.forEach((l, i) => { lefts[i] = Math.max(l, i ? lefts[i - 1] + w + CARD.gap : span.from); });
  for (let i = n - 1; i >= 0; i--) lefts[i] = Math.min(lefts[i], i === n - 1 ? span.to - w : lefts[i + 1] - w - CARD.gap);
  return assignments.map(({ s, x }, i) => ({ s, x, left: lefts[i], w, h: s.future ? CARD.head + CARD.pad / 2 : CARD.head + CARD.row * cardRows(s).length + CARD.pad }));
}

/** "Class 4: Title", or the title of a class without a number, or an assignment's title. */
export const sessionName = (session) => session.kind !== "class" ? session.title
  : session.number === null ? session.title : `Class ${session.number}${session.title ? `: ${session.title}` : ""}`;

/** A median as written: whole, or to one decimal place (a median of an even count can fall between two scores). */
export const formatMedian = (median) => (median === null ? "–" : String(Math.round(median * 10) / 10));
