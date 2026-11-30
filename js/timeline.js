// Interactive semester timeline. Classes jut up as single scores; assignments hang below as groups of scores.
// The semester so far, and the next session, sit on a darker box; sessions still to come are greyed out and packed
// closer together. Only the next session (or one left empty before it) can be filled in.
// Everything is edited in place: click a score to change or remove it, a "+" slot to choose a score and add it.
// With `{ editable: true }`, the sessions themselves can be edited on the line: drag a session's handle along it to move
// the session, click a "+" between sessions to add a class or an assignment there, and click a session's "×" (shown
// when pointing at it) to remove it. Clicking the handle opens the session's menu: the same, from the keyboard, and for
// an assignment how many times its scores count in the CO model. A score's menu can then also add an LO to a CO.

import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm";
import { openPopover, closePopover } from "./popover.js";
import { MAX_ASSIGNMENTS, MAX_LOS } from "./store.js";
import { NUMBER_WORDS } from "./data.js";

const VIEW = { w: 1000, h: 300 };
const AXIS_Y = 130;
const STEM = 46;
const R = 15;
const CELL = 38;
const MAX_ROWS = 3;
const FUTURE = 0.4; // a future session takes this share of a past session's space
const SCORES = [0, 1, 2, 3, 4, 5];
const DEFAULT_SCORE = 3; // a new score starts here until another is picked
const MULTIPLIERS = [1, 2, 3, 4, 5]; // how many times an assignment's scores can count in the CO model
const escape = (text) => text.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

const sum = (xs) => xs.reduce((a, b) => a + b, 0);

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

export function createTimeline(svg, store, { editable = false } = {}) {
  const root = d3.select(svg).attr("viewBox", `0 0 ${VIEW.w} ${VIEW.h}`);
  const past = root.append("rect").attr("class", "tl-past").attr("rx", 18);
  root.append("line").attr("class", "tl-axis").attr("x1", 20).attr("x2", VIEW.w - 20).attr("y1", AXIS_Y).attr("y2", AXIS_Y);
  const layer = root.append("g");
  const inserts = root.append("g").attr("class", "tl-inserts");
  let xs = []; // each session's place along the line, as last drawn
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const seen = new Set(); // scores already drawn, so only new ones pop in
  let drawn = false;

  const course = () => store.get();
  const typeOf = (id) => course().assessmentTypes.find((t) => t.id === id);

  /* ---------- popovers ---------- */

  /** The score buttons and each CO's LO chips, with `value` and `lo` pressed. */
  function picker(value, lo) {
    return `
      <div class="popover__scores" role="group" aria-label="Score">
        ${SCORES.map((n) => `<button type="button" class="swatch swatch--${n}" data-value="${n}" aria-pressed="${n === value}">${n}</button>`).join("")}
      </div>
      ${course().outcomes.map((co) => `
        <div class="popover__group" role="group" aria-label="${co.name} learning outcomes">
          <span class="popover__co">${co.name}</span>
          ${co.los.map((name) => `<button type="button" class="chip" data-lo="${name}" aria-pressed="${name === lo}">${name}</button>`).join("")}
          ${editable ? `<button type="button" class="chip chip--add" data-add-lo="${co.id}" ${allLOs().length >= MAX_LOS ? "disabled" : ""}>+ LO</button>` : ""}
        </div>`).join("")}`;
  }

  const allLOs = () => course().outcomes.flatMap((o) => o.los);

  /** Add a new LO ("LO Five", …) to a CO; returns its name, or null if there's no room. */
  function newLO(outcomeId) {
    const taken = allLOs();
    let n = taken.length + 1;
    const name = (k) => `LO ${NUMBER_WORDS[k - 1] ?? k}`;
    while (taken.includes(name(n))) n += 1;
    return store.addLO(outcomeId, name(n)) ? name(n) : null;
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
      pop.onclick = (e) => {
        const button = e.target.closest("button");
        if (!button || button.disabled) return;
        if (button.dataset.value) store.editScore(id, { score: Number(button.dataset.value) });
        else if (button.dataset.lo) store.editScore(id, { lo: button.dataset.lo });
        else if (button.dataset.addLo) {
          const lo = newLO(button.dataset.addLo);
          if (lo) store.editScore(id, { lo });
        }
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
      pop.onclick = (e) => {
        const button = e.target.closest("button");
        if (!button || button.disabled) return;
        if (button.dataset.value) draft.score = Number(button.dataset.value);
        else if (button.dataset.lo) draft.lo = button.dataset.lo;
        else if (button.dataset.addLo) draft.lo = newLO(button.dataset.addLo) ?? draft.lo;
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

  /** A session's own menu: move it, add a session after it, remove it, and (an assignment) rename it and set its ×N. */
  function editSession(id, anchor) {
    openPopover(anchor, "Edit session", function fill(pop) {
      const c = course();
      const i = c.sessions.findIndex((s) => s.id === id);
      if (i < 0) return closePopover();
      const session = c.sessions[i];
      const type = typeOf(session.type);
      const isClass = session.type === "class";
      const full = c.assessmentTypes.filter((t) => t.id !== "class").length >= MAX_ASSIGNMENTS;
      pop.innerHTML = `
        <p class="popover__title">${escape(isClass ? session.name : type.name)}</p>
        ${isClass ? "" : `
          <div class="popover__group" role="group" aria-label="How many times its scores count in the CO model">
            <span class="popover__co">Counts in the CO model</span>
            ${MULTIPLIERS.map((n) => `<button type="button" class="chip" data-multiplier="${n}" aria-pressed="${n === type.multiplier}">×${n}</button>`).join("")}
          </div>`}
        <div class="popover__group" role="group" aria-label="Move">
          <span class="popover__co">Move</span>
          <button type="button" class="chip" data-move="-1" ${i === 0 ? "disabled" : ""}>← Earlier</button>
          <button type="button" class="chip" data-move="1" ${i === c.sessions.length - 1 ? "disabled" : ""}>Later →</button>
        </div>
        <div class="popover__group" role="group" aria-label="Add after this">
          <span class="popover__co">Add after</span>
          <button type="button" class="chip" data-insert="class">+ Class</button>
          <button type="button" class="chip" data-insert="assignment" ${full ? "disabled" : ""}>+ Assignment</button>
        </div>
        <button type="button" class="popover__remove" data-remove>Remove ${isClass ? "class" : "assignment"}${store.scoresIn(id).length ? " and its scores" : ""}</button>`;
      pop.onclick = (e) => {
        const button = e.target.closest("button");
        if (!button || button.disabled) return;
        if (button.dataset.multiplier) store.setMultiplier(type.id, Number(button.dataset.multiplier));
        else if (button.dataset.move) store.moveSession(id, Number(button.dataset.move));
        else if (button.dataset.insert === "class") return void (store.insertClass(i), closePopover());
        else if (button.dataset.insert === "assignment") return void (store.addAssignment(freshAssignment(), i), closePopover());
        else if ("remove" in button.dataset) return void (store.removeSession(id), closePopover());
        fill(pop);
        pop.querySelector(`[data-move="${button.dataset.move}"]:not(:disabled), [data-multiplier="${button.dataset.multiplier}"]`)?.focus();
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

  /** Add a class or an assignment at place `index` in the semester. */
  function insertAt(index, anchor) {
    openPopover(anchor, "Add a session here", (pop) => {
      const full = course().assessmentTypes.filter((t) => t.id !== "class").length >= MAX_ASSIGNMENTS;
      pop.innerHTML = `
        <p class="popover__title">Add here</p>
        <div class="popover__group">
          <button type="button" class="chip" data-insert="class">+ Class</button>
          <button type="button" class="chip" data-insert="assignment" ${full ? "disabled" : ""}>+ Assignment</button>
        </div>`;
      pop.onclick = (e) => {
        const button = e.target.closest("[data-insert]");
        if (!button || button.disabled) return;
        if (button.dataset.insert === "class") store.insertClass(index - 1);
        else store.addAssignment(freshAssignment(), index - 1);
        closePopover();
      };
    });
  }

  /**
   * The handle on the line: drag it along the line to move the session, or click it (or press Enter) for its menu.
   * While dragged, the session follows the pointer; let go, and it takes the place nearest where it was dropped.
   */
  function sessionHandle(g, session) {
    const handle = g.append("g").attr("class", "tl-handle").attr("transform", `translate(0,${AXIS_Y})`);
    let dragged = false;
    asButton(handle, `${session.name}: drag along the line to move it, or open its menu`, (el) => {
      if (dragged) return void (dragged = false);
      editSession(session.id, el);
    });
    handle.append("circle").attr("r", 7);
    const node = g.node();
    const toView = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x;
    handle.on("pointerdown", (e) => {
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

  /** A "×" on a session (shown when pointing at it) that removes it, with its scores. */
  function removeButton(g, session, x, y) {
    const isClass = session.type === "class";
    const b = g.append("g").attr("class", "tl-remove").attr("transform", `translate(${x},${y})`);
    asButton(b, `Remove ${isClass ? session.name : typeOf(session.type).name}${store.scoresIn(session.id).length ? " and its scores" : ""}`, () => store.removeSession(session.id));
    b.append("circle").attr("r", 8);
    b.append("text").text("×");
  }

  /** "+" buttons on the line, before, between and after the sessions, to add a class or an assignment there. */
  function drawInserts(t) {
    const gaps = xs.length ? [xs[0] - 16, ...xs.slice(1).map((x, i) => (x + xs[i]) / 2), xs.at(-1) + 16] : [VIEW.w / 2];
    inserts.selectAll("g.tl-insert")
      .data(gaps)
      .join((enter) => {
        const g = enter.append("g").attr("class", "tl-insert").attr("transform", (x) => `translate(${x},${AXIS_Y})`);
        g.append("circle").attr("r", 7);
        g.append("text").text("+");
        return g;
      })
      .each(function (_, index) {
        asButton(d3.select(this), `Add a class or an assignment here (place ${index + 1})`, (el) => insertAt(index, el));
      })
      .transition(t)
      .attr("transform", (x) => `translate(${x},${AXIS_Y})`);
  }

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
    g.append("text").attr("class", "tl-lo").attr("y", top - 2 * R - 12).text(course().loShort[score.lo] ?? score.lo);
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
      g.append("text").attr("class", "tl-lo tl-lo--small").attr("x", x).attr("y", y + R + 4).text(course().loShort[score.lo] ?? score.lo);
    });
    const { x, y } = cell(scores.length);
    addSlot(g, x, y, R - 2, `Add a score to ${session.name}`, session.id);
    return w / 2;
  }

  function render() {
    const { sessions } = course();
    const now = store.nowIndex();
    const units = sessions.map((_, i) => (i <= now ? 1 : FUTURE));
    const unit = (VIEW.w - 80) / sum(units);
    xs = units.map((u, i) => 40 + (sum(units.slice(0, i)) + u / 2) * unit);
    const state = (i) => (i < now ? "past" : i === now ? "next" : "future");
    const t = d3.transition().duration(drawn && !reduceMotion.matches ? 600 : 0).ease(d3.easeCubicInOut);

    // Behind the semester so far and the next session.
    const pastEnd = 40 + sum(units.slice(0, now + 1)) * unit + 6;
    past.transition(t).attr("x", 14).attr("y", 14).attr("width", Math.max(0, Math.min(VIEW.w - 14, pastEnd) - 14)).attr("height", VIEW.h - 28);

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
          // The "×" sits just under the line for a class, and on the card's corner for an assignment.
          removeButton(g, session, half ?? 0, half === null ? AXIS_Y + 20 : AXIS_Y + 22);
          sessionHandle(g, session);
        }
        else if (state(i) === "future") asButton(g, `${session.name} hasn't happened yet`, shake).attr("aria-disabled", "true");
        if (editable || state(i) !== "future") g.attr("tabindex", null).attr("role", null).attr("aria-label", null).on("click", null).on("keydown", null);
      })
      .transition(t)
      .attr("transform", (d, i) => `translate(${xs[i]},0)`);

    if (editable) drawInserts(t);
    course().scores.forEach((s) => seen.add(s.id));
    drawn = true;
  }

  return { render, editScore };
}
