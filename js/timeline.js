// Interactive semester timeline. Classes jut up as single scores; assignments hang below as groups of scores.
// The semester so far, and the next session, sit on a darker box; sessions still to come are greyed out and packed
// closer together. Only the next session (or one left empty before it) can be filled in.
// Everything is edited in place: click a score to change or remove it, a "+" slot to choose a score and add it.
// With `{ editable: true }`, the sessions themselves can be edited on the line: drag a session's handle along it to move
// the session, drag a hollow "Class" or "Assignment" from the right of the line onto it to add one there, and click a
// session itself (or its handle) to open its menu: its weight (how many times its scores count in the CO model) and
// removing it. From the keyboard, a handle's arrow keys move its session. A score's menu can then also add an LO/HC to
// a CO by name, with suggestions from `searchLOs(query)` ({ value, label, note }, as for js/suggest.js) as it's typed.
// The timeline is only as tall as its fullest assignment needs: the svg's viewBox (and its `--tl-fill`, its height as a
// share of the tallest it can be, for pages that set its height) follow the cards hanging below the line.

import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm";
import { openPopover, closePopover } from "./popover.js";
import { MAX_ASSIGNMENTS, MAX_LOS } from "./store.js";
import { attachSuggestions } from "./suggest.js";

const VIEW = { w: 1000, h: 300 }; // h: the tallest the timeline gets (its fullest assignment cards)
const NEW = { x: 962, w: 40 };
// The box behind the semester so far: its top, just above the names over the class scores, and how far it runs below
// the bottom of the fullest assignment card.
const PAST = { top: 24, below: 12 }; // where the hollow sessions to drag in sit, right of the line (editable only)
const AXIS_Y = 130;
const START = 120; // where the first session's room begins, after the "In class" / "Assignments" labels
const STEM = 46;
const R = 15;
const CELL = 38;
const MAX_ROWS = 2; // an assignment's scores stack two deep, then spread sideways
const FUTURE = 0.4; // a future session takes this share of a past session's space
const SCORES = [0, 1, 2, 3, 4, 5];
const DEFAULT_SCORE = 3; // a new score starts here until another is picked
const MULTIPLIERS = [1, 2, 3, 4, 5]; // how many times an assignment's scores can count in the CO model
const escape = (text) => text.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const CHAR = 0.6; // a character's width, as a share of its font size

/** An LO/HC's name, cut off after as many characters as fit in `room` at `size` (its whole name is given on hover). */
function loLabel(g, name, room, size, attrs) {
  const chars = Math.max(3, Math.floor(room / (size * CHAR)));
  const text = g.append("text").text(name.length > chars ? name.slice(0, chars) : name);
  Object.entries(attrs).forEach(([k, v]) => text.attr(k, v));
  text.append("title").text(name);
  return text;
}

/** Make an SVG group behave like a button. */
function asButton(g, label, onActivate) {
  g.attr("tabindex", 0).attr("role", "button").attr("aria-label", label)
    .on("click", (e) => {
      e.stopPropagation();
      onActivate(e.currentTarget);
    })
    .on("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onActivate(e.currentTarget);
      }
    });
  return g;
}

export function createTimeline(svg, store, { editable = false, searchLOs = null } = {}) {
  const root = d3.select(svg).attr("viewBox", `0 0 ${VIEW.w} ${VIEW.h}`);
  const past = root.append("rect").attr("class", "tl-past").attr("rx", 18);
  const right = editable ? NEW.x - NEW.w / 2 - 24 : VIEW.w - 20; // where the line ends, leaving room for the hollow sessions
  root.append("line").attr("class", "tl-axis").attr("x1", 20).attr("x2", right).attr("y1", AXIS_Y).attr("y2", AXIS_Y);
  // Faint labels at the start of the line, before the first session: classes above it, assignments below it.
  [{ text: "In class", y: AXIS_Y - 12 }, { text: "Assignments", y: AXIS_Y + 24 }].forEach(({ text, y }) =>
    root.append("text").attr("class", "tl-side-label").attr("x", 22).attr("y", y).text(text));
  const layer = root.append("g");
  const dropMark = root.append("line").attr("class", "tl-drop").attr("y1", 20).attr("y2", AXIS_Y + 60).attr("visibility", "hidden");
  let xs = []; // each session's place along the line, as last drawn
  let height = VIEW.h;
  let classRoom = 60; // how wide an LO/HC name over a class score can be, as last drawn
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const seen = new Set(); // scores already drawn, so only new ones pop in
  let drawn = false;

  const course = () => store.get();
  const typeOf = (id) => course().assessmentTypes.find((t) => t.id === id);

  /* ---------- popovers ---------- */

  /**
   * The score buttons and each CO's LO/HC chips, with `value` and `lo` pressed. Editable, each CO also has a field to
   * add an LO/HC by name, suggesting Minerva's as it's typed in (when `searchLOs` is given).
   */
  function picker(value, lo) {
    return `
      <div class="popover__scores" role="group" aria-label="Score">
        ${SCORES.map((n) => `<button type="button" class="swatch swatch--${n}" data-value="${n}" aria-pressed="${n === value}">${n}</button>`).join("")}
      </div>
      ${course().outcomes.map((co) => `
        <div class="popover__group" role="group" aria-label="${co.name} LO/HCs">
          <span class="popover__co">${co.name}</span>
          ${co.los.map((name) => `<button type="button" class="chip" data-lo="${escape(name)}" aria-pressed="${name === lo}">${escape(name)}</button>`).join("")}
          ${editable ? `<input class="popover__lo-search" data-outcome="${escape(co.id)}" placeholder="+ Add an LO/HC" aria-label="Add an LO/HC to ${escape(co.name)}: type its name or course code" ${allLOs().length >= MAX_LOS ? "disabled" : ""}>` : ""}
        </div>`).join("")}`;
  }

  const allLOs = () => course().outcomes.flatMap((o) => o.los);

  /**
   * The LO/HC called `name` in a CO, added if it's new; returns its name, or null if it can't be added (no room, or
   * the name is used in another CO).
   */
  function namedLO(outcomeId, name) {
    if (course().outcomes.find((o) => o.id === outcomeId)?.los.includes(name)) return name;
    return store.addLO(outcomeId, name) ? name : null;
  }

  /**
   * Let a menu's "Add an LO/HC" fields add one, once: by picking a suggestion, or by typing a name and pressing Enter
   * (leaving the field adds nothing). `choose(name)` then gives the score that LO/HC.
   */
  function wireLOSearch(pop, choose) {
    if (pop.dataset.loSearch) return;
    pop.dataset.loSearch = "on";
    if (searchLOs) attachSuggestions(pop, ".popover__lo-search", searchLOs);
    const addFrom = (input) => {
      const name = input.value.trim();
      const lo = name && namedLO(input.dataset.outcome, name);
      if (lo) choose(lo);
    };
    pop.addEventListener("change", (e) => {
      if (e.target.matches(".popover__lo-search") && !e.isTrusted) addFrom(e.target); // a suggestion picked
    });
    pop.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.matches(".popover__lo-search")) {
        e.preventDefault();
        addFrom(e.target);
      }
    });
  }

  /** Keep focus on the button just pressed after the popover is redrawn. */
  const refocus = (pop, button) => pop.querySelector(`[data-value="${button.dataset.value}"], [data-lo="${button.dataset.lo}"]`)?.focus();

  /** Edit an existing score in place; it can be removed from here too, where the timeline's order allows. */
  function editScore(id, anchor) {
    const session = course().sessions.find((s) => s.id === course().scores.find((x) => x.id === id).session);
    openPopover(anchor, `Edit score from ${session.name}`, function fill(pop) {
      const score = course().scores.find((s) => s.id === id);
      if (!score) return closePopover();
      const removable = store.canRemove(id);
      pop.innerHTML = `
        <p class="popover__title">${session.name}</p>
        ${picker(score.score, score.lo)}
        <button type="button" class="popover__remove" data-remove ${removable ? "" : "disabled"}>Remove score</button>
        ${removable ? "" : `<p class="popover__hint">Only the latest score, or one of several in an assignment, can be removed.</p>`}`;
      wireLOSearch(pop, (lo) => {
        store.editScore(id, { lo });
        fill(pop);
      });
      pop.onclick = (e) => {
        const button = e.target.closest("button");
        if (!button || button.disabled) return;
        if (button.dataset.value) store.editScore(id, { score: Number(button.dataset.value) });
        else if (button.dataset.lo) store.editScore(id, { lo: button.dataset.lo });
        else if ("remove" in button.dataset) return void (store.removeScore(id), closePopover());
        fill(pop);
        refocus(pop, button);
      };
    });
  }

  /** Choose a new score's value and LO, then add it with "Add score". */
  function add(sessionId, anchor) {
    const session = course().sessions.find((s) => s.id === sessionId);
    const draft = { score: DEFAULT_SCORE, lo: course().scores.at(-1)?.lo ?? course().outcomes[0].los[0] };
    openPopover(anchor, `Add a score to ${session.name}`, function fill(pop) {
      pop.innerHTML = `
        <p class="popover__title">${session.name}</p>
        ${picker(draft.score, draft.lo)}
        <button type="button" class="popover__add" data-add>Add score</button>`;
      wireLOSearch(pop, (lo) => {
        draft.lo = lo;
        fill(pop);
      });
      pop.onclick = (e) => {
        const button = e.target.closest("button");
        if (!button || button.disabled) return;
        if (button.dataset.value) draft.score = Number(button.dataset.value);
        else if (button.dataset.lo) draft.lo = button.dataset.lo;
        else if ("add" in button.dataset) {
          const id = store.addScore(sessionId);
          if (id) store.editScore(id, draft);
          return void closePopover();
        }
        fill(pop);
        refocus(pop, button);
      };
    });
  }

  /**
   * A session's own menu: its weight (how many times its scores count in the CO model; a class's is every class's)
   * and removing it.
   */
  function editSession(id, anchor) {
    openPopover(anchor, "Edit session", function fill(pop) {
      const session = course().sessions.find((s) => s.id === id);
      if (!session) return closePopover();
      const type = typeOf(session.type);
      const isClass = session.type === "class";
      pop.innerHTML = `
        <p class="popover__title">${escape(isClass ? session.name : type.name)}</p>
        <div class="popover__group" role="group" aria-label="Weight: how many times its scores count">
          <span class="popover__co">Weight${isClass ? " of every class" : ""}</span>
          ${MULTIPLIERS.map((n) => `<button type="button" class="chip" data-multiplier="${n}" aria-pressed="${n === type.multiplier}">×${n}</button>`).join("")}
        </div>
        <button type="button" class="popover__remove" data-remove>Remove ${isClass ? "class" : "assignment"}${store.scoresIn(id).length ? " and its scores" : ""}</button>
        <p class="popover__fine">Weights only influence the CO model.</p>`;
      pop.onclick = (e) => {
        const button = e.target.closest("button");
        if (!button || button.disabled) return;
        if (button.dataset.multiplier) store.setMultiplier(type.id, Number(button.dataset.multiplier));
        else if ("remove" in button.dataset) return void (store.removeSession(id), closePopover());
        fill(pop);
        pop.querySelector(`[data-multiplier="${button.dataset.multiplier}"]`)?.focus();
      };
    });
  }

  /** A name not used yet: "Assignment 4", … */
  function freshAssignment() {
    const taken = course().assessmentTypes.map((t) => t.name);
    let n = taken.length;
    while (taken.includes(`Assignment ${n}`)) n += 1;
    return `Assignment ${n}`;
  }

  /**
   * The handle on the line: drag it along the line to move the session, or click it (or press Enter) for its menu.
   * While dragged, the session follows the pointer; let go, and it takes the place nearest where it was dropped.
   */
  function sessionHandle(g, session) {
    const handle = g.append("g").attr("class", "tl-handle").attr("transform", `translate(0,${AXIS_Y})`);
    let dragged = false;
    asButton(handle, `${session.name}: drag along the line (or use the arrow keys) to move it, or open its menu`, (el) => {
      if (dragged) return void (dragged = false);
      editSession(session.id, el);
    });
    handle.append("circle").attr("r", 7);
    // From the keyboard, the arrow keys move it.
    handle.on("keydown.move", (e) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!by) return;
      e.preventDefault();
      store.moveSession(session.id, by);
      layer.selectAll("g.session").filter((d) => d.id === session.id).select(".tl-handle").node()?.focus();
    });
    const node = g.node();
    const toView = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x;
    handle.on("pointerdown", (e) => {
      e.preventDefault(); // no text selected while dragging
      const start = toView(e);
      const i = course().sessions.findIndex((s) => s.id === session.id);
      const from = xs[i];
      handle.node().setPointerCapture(e.pointerId);
      const move = (ev) => {
        const dx = toView(ev) - start;
        if (!dragged && Math.abs(dx) < 5) return;
        dragged = true;
        node.classList.add("is-dragging");
        node.setAttribute("transform", `translate(${from + dx},0)`);
      };
      const up = (ev) => {
        handle.node().removeEventListener("pointermove", move);
        handle.node().removeEventListener("pointerup", up);
        node.classList.remove("is-dragging");
        if (!dragged) return;
        const x = from + toView(ev) - start;
        const to = d3.minIndex(xs, (sx) => Math.abs(sx - x));
        if (to === i) render();
        else store.moveSessionTo(session.id, to);
      };
      handle.node().addEventListener("pointermove", move);
      handle.node().addEventListener("pointerup", up);
    });
  }

  /** Where a new session can go: before, between and after the sessions on the line. */
  const gaps = () => (xs.length ? [xs[0] - 16, ...xs.slice(1).map((x, i) => (x + xs[i]) / 2), xs.at(-1) + 16] : [(20 + right) / 2]);

  /**
   * The hollow "Class" and "Assignment" right of the line: drag one onto the line to add that kind of session there.
   * While dragged, it follows the pointer and a mark shows where it would go; let go off the timeline, and it goes back.
   */
  function hollowSessions() {
    const shelf = root.append("g").attr("class", "tl-new");
    const hint = shelf.append("text").attr("class", "tl-new__hint").attr("x", NEW.x).attr("y", AXIS_Y + 76);
    ["Drag onto", "the line"].forEach((line, i) => hint.append("tspan").attr("x", NEW.x).attr("dy", i ? "1.2em" : 0).text(line));
    // A class is a bare hollow score on its stem; an assignment a hollow card marked "A".
    const kinds = [
      { kind: "class", y: AXIS_Y - STEM - R },
      { kind: "assignment", y: AXIS_Y + 40 },
    ];
    kinds.forEach(({ kind, y }) => {
      const g = shelf.append("g").attr("class", `tl-new__item tl-new__item--${kind}`).attr("transform", `translate(${NEW.x},${y})`)
        .attr("role", "img").attr("aria-label", `A new ${kind}: drag it onto the timeline to add one`);
      if (kind === "class") {
        g.append("line").attr("class", "tl-new__stem").attr("y1", R).attr("y2", STEM + R);
        g.append("circle").attr("r", R);
      } else {
        g.append("rect").attr("x", -NEW.w / 2).attr("y", -18).attr("width", NEW.w).attr("height", 36).attr("rx", 8);
        g.append("text").attr("class", "tl-new__label").text("A");
      }
      const toView = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      /** The gap nearest a point, if it's over the timeline. */
      const target = (p) => (p.y > 0 && p.y < height && p.x < right + 30 ? d3.minIndex(gaps(), (x) => Math.abs(x - p.x)) : -1);
      g.on("pointerdown", (e) => {
        if (kind === "assignment" && full()) return;
        e.preventDefault();
        const start = toView(e);
        g.node().setPointerCapture(e.pointerId);
        g.classed("is-dragging", true);
        const move = (ev) => {
          const p = toView(ev);
          g.attr("transform", `translate(${NEW.x + p.x - start.x},${y + p.y - start.y})`);
          const k = target(p);
          dropMark.attr("visibility", k < 0 ? "hidden" : "visible").attr("x1", gaps()[k]).attr("x2", gaps()[k]);
        };
        const up = (ev) => {
          g.node().removeEventListener("pointermove", move);
          g.node().removeEventListener("pointerup", up);
          g.classed("is-dragging", false);
          dropMark.attr("visibility", "hidden");
          g.attr("transform", `translate(${NEW.x},${y})`);
          const k = target(toView(ev));
          if (k < 0) return;
          if (kind === "class") store.insertClass(k - 1);
          else store.addAssignment(freshAssignment(), k - 1);
        };
        g.node().addEventListener("pointermove", move);
        g.node().addEventListener("pointerup", up);
      });
    });
    return () => shelf.select(".tl-new__item--assignment").classed("is-disabled", full());
  }

  /** No room for another assignment. */
  const full = () => course().assessmentTypes.filter((t) => t.id !== "class").length >= MAX_ASSIGNMENTS;
  const refreshShelf = editable ? hollowSessions() : () => {};

  function shake(el) {
    el.classList.remove("is-shaking");
    void el.getBoundingClientRect();
    el.classList.add("is-shaking");
  }

  /* ---------- drawing ---------- */

  function scoreToken(parent, score, x, y, r, label) {
    const g = parent.append("g").attr("class", "tl-token").attr("transform", `translate(${x},${y})`).attr("data-score", score.id);
    asButton(g, `${label}: ${score.lo}, score ${score.score}. Edit`, (el) => editScore(score.id, el));
    const inner = g.append("g").attr("class", `tl-token__inner token--score-${score.score}${drawn && !seen.has(score.id) ? " is-new" : ""}`);
    inner.append("circle").attr("r", r);
    inner.append("text").text(score.score);
    return g;
  }

  function addSlot(parent, x, y, r, label, sessionId) {
    const g = parent.append("g").attr("class", "tl-slot").attr("transform", `translate(${x},${y})`);
    asButton(g, label, (el) => add(sessionId, el));
    const inner = g.append("g").attr("class", "tl-slot__inner");
    inner.append("circle").attr("class", "tl-slot__pulse").attr("r", r);
    inner.append("circle").attr("r", r);
    inner.append("text").text("+");
  }

  function drawClass(g, session, state) {
    const [score] = store.scoresIn(session.id);
    const top = AXIS_Y - STEM;
    if (state === "future") {
      g.append("line").attr("class", "tl-stem").attr("y1", AXIS_Y).attr("y2", AXIS_Y - 16);
      g.append("circle").attr("class", "tl-dot").attr("cy", AXIS_Y - 20).attr("r", 5);
      return;
    }
    g.append("line").attr("class", "tl-stem").attr("y1", AXIS_Y).attr("y2", top);
    if (state === "next" || !score) return addSlot(g, 0, top - R, R, `Add a score for ${session.name}`, session.id);
    scoreToken(g, score, 0, top - R, R, session.name);
    loLabel(g, course().loShort[score.lo] ?? score.lo, classRoom, 12, { class: "tl-lo", y: top - 2 * R - 12 });
  }

  function drawAssignment(g, session, state) {
    const type = typeOf(session.type);
    const scores = store.scoresIn(session.id);
    const cardY = AXIS_Y + 22;

    g.append("line").attr("class", "tl-stem").attr("y1", AXIS_Y).attr("y2", cardY);
    if (state === "future") {
      g.append("rect").attr("class", "tl-card").attr("x", -18).attr("y", cardY).attr("width", 36).attr("height", 36).attr("rx", 8);
      g.append("text").attr("class", "tl-name").attr("y", cardY + 18).text(type.shortName);
      return 18;
    }

    const cells = scores.length + 1; // the last cell adds a score
    const rows = Math.min(MAX_ROWS, cells);
    const cols = Math.ceil(cells / rows);
    const w = cols * CELL + 8;
    const h = 22 + rows * CELL;
    g.append("rect").attr("class", "tl-card").attr("x", -w / 2).attr("y", cardY).attr("width", w).attr("height", h).attr("rx", 10);
    g.append("text").attr("class", "tl-name").attr("y", cardY + 13).text(type.shortName);

    const cell = (j) => ({ x: -w / 2 + 4 + Math.floor(j / rows) * CELL + CELL / 2, y: cardY + 22 + (j % rows) * CELL + CELL / 2 - 5 });
    scores.forEach((score, j) => {
      const { x, y } = cell(j);
      scoreToken(g, score, x, y, R - 2, session.name);
      loLabel(g, course().loShort[score.lo] ?? score.lo, CELL - 2, 9, { class: "tl-lo tl-lo--small", x, y: y + R + 4 });
    });
    const { x, y } = cell(scores.length);
    addSlot(g, x, y, R - 2, `Add a score to ${session.name}`, session.id);
    return w / 2;
  }

  function render() {
    const { sessions } = course();
    const now = store.nowIndex();
    const units = sessions.map((_, i) => (i <= now ? 1 : FUTURE));
    // The last session sits far enough in from the end of the line for its assignment card to fit before the hollow sessions.
    const unit = (right - START + 40 - (editable ? 110 : 60)) / sum(units);
    // Crowded, the LO/HC names over the class scores would run into each other: they show only when pointed at, when
    // there's room for more of the name (the rest are hidden). Otherwise each has its session's room.
    const crowded = unit < 64;
    svg.classList.toggle("is-crowded", crowded);
    classRoom = crowded ? 120 : unit - 6;
    xs = units.map((u, i) => START + (sum(units.slice(0, i)) + u / 2) * unit);
    const state = (i) => (i < now ? "past" : i === now ? "next" : "future");
    const t = d3.transition().duration(drawn && !reduceMotion.matches ? 600 : 0).ease(d3.easeCubicInOut);

    // Behind the semester so far and the next session.
    const pastEnd = START + sum(units.slice(0, now + 1)) * unit + 6;
    // Only as tall as the fullest assignment card needs (a card grows a row per score, up to MAX_ROWS).
    const rows = sessions.map((s, i) => (s.type === "class" || state(i) === "future" ? 0 : Math.min(MAX_ROWS, store.scoresIn(s.id).length + 1)));
    const cardBottom = Math.max(AXIS_Y + 22 + 36, ...rows.map((r) => AXIS_Y + 22 + 22 + r * CELL));
    height = Math.min(VIEW.h, Math.max(editable ? AXIS_Y + 104 : 0, cardBottom + PAST.below + 6)); // editable: room for the hint
    root.transition(t).attr("viewBox", `0 0 ${VIEW.w} ${height}`);
    svg.style.setProperty("--tl-fill", height / VIEW.h);

    past.transition(t).attr("x", 14).attr("y", PAST.top).attr("width", Math.max(0, Math.min(right + 6, pastEnd) - 14)).attr("height", Math.max(AXIS_Y + 40, cardBottom + PAST.below) - PAST.top);

    layer.selectAll("g.session")
      .data(sessions, (d) => d.id)
      .join((enter) => enter.append("g").attr("transform", (d, i) => `translate(${xs[i]},0)`))
      .attr("class", (d, i) => `session is-${state(i)}`)
      .each(function (session, i) {
        const g = d3.select(this);
        g.selectAll("*").remove();
        if (session.type === "class") drawClass(g, session, state(i));
        const half = session.type === "class" ? null : drawAssignment(g, session, state(i));
        if (editable) {
          // Clicking the session itself (not one of its scores) opens its menu; a class is given a strip to click.
          if (half === null) g.insert("rect", ":first-child").attr("class", "tl-hit").attr("x", -12).attr("y", AXIS_Y - STEM).attr("width", 24).attr("height", STEM);
          g.on("click", (e) => {
            if (e.target.closest(".tl-token, .tl-slot, .tl-handle")) return;
            editSession(session.id, g.select(".tl-handle").node());
          });
          sessionHandle(g, session);
        }
        else if (state(i) === "future") asButton(g, `${session.name} hasn't happened yet`, shake).attr("aria-disabled", "true");
        if (!editable && state(i) !== "future") g.attr("tabindex", null).attr("role", null).attr("aria-label", null).on("click", null).on("keydown", null);
      })
      .transition(t)
      .attr("transform", (d, i) => `translate(${xs[i]},0)`);

    refreshShelf();
    course().scores.forEach((s) => seen.add(s.id));
    drawn = true;
  }

  return { render, editScore };
}
