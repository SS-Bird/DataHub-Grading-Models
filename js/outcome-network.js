// The LO/HCs a loaded course has scored so far, as a network (the Faculty Overview): a node per class (blue) and per
// assignment (red), each darker the later it comes, joined to a node per LO/HC scored in it, by a link as thick as
// how many scores it took there. An LO/HC's node is as big as how many times it was scored in all, and named beneath.
// LOs (gold) and HCs (dark) each also join a node of their own, so they gather by kind; class participation (grey) is
// neither, and sits above the classes; scores with no outcome (NA) are left out. Classes and assignments are pulled into two
// loose lines, classes above and assignments below, in semester order; the LO/HCs settle between them, LOs towards
// the left (the LOs node) and HCs towards the right (the HCs node), just above the assignments.
// Nodes can be dragged; pointing at one picks out its links.

import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm";
import { sessionName } from "./course-timeline.js";
import { outcomeKind, shortOutcome } from "./outcomes.js";

const VIEW = { w: 1000, h: 700 };
const LABEL = { size: 14, chars: 18, char: 7.6 }; // an LO/HC's name: its size, most characters shown, and a character's width
// Where classes and assignments are pulled to, as a share of the height, and class participation, above the classes.
const LINES = { participation: 0.06, class: 0.2, assignment: 0.86 };
// Where the rest drift to: LOs towards the LOs node's side, HCs towards the HCs node's, both a little below the middle,
// just above the assignments; class participation to the middle, above the classes. Shares of the width and height.
const DRIFT = { lo: { x: 0.36, y: 0.62 }, hc: { x: 0.64, y: 0.62 }, participation: { x: 0.5 } };
export const COLORS = {
  class: ["#bcdcf2", "#08345c"], // earliest to latest
  assignment: ["#f5c2bd", "#7a1510"],
  lo: "#efb81e",
  hc: "#3c3732",
  participation: "#8c8c8c",
};
const HUB_NAMES = { lo: "LOs", hc: "HCs" };
// The LOs and HCs nodes stay put, out of the crowd: LOs at the left, HCs at the right, halfway down (shares of the view).
const HUB_AT = { lo: { x: 0.07, y: 0.5 }, hc: { x: 0.93, y: 0.5 } };
const HUB_R = 34;

/** An LO/HC's name as shown on its node: short, and cut off if it's long (its whole name is given on hover). */
const nodeName = (name) => {
  const short = shortOutcome(name);
  return short.length > LABEL.chars ? `${short.slice(0, LABEL.chars - 1)}…` : short;
};

const ASSIGNMENT_R = { min: 14, max: 34 }; // an assignment's node, from the lightest assignment to the heaviest

/**
 * Draw the network into `svg`. Returns { stop, sizeAssignments }: `stop()` stops its simulation;
 * `sizeAssignments(weightOf)` sizes each assignment's node by its weight (`weightOf(session)`, any scale), relative to
 * the heaviest.
 */
export function drawOutcomeNetwork(svg, allSessions) {
  const sessions = allSessions.filter((s) => !s.future); // assignments still to come have nothing to join
  const root = d3.select(svg).attr("viewBox", `0 0 ${VIEW.w} ${VIEW.h}`);
  root.selectAll("*").remove();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Sessions, in semester order, and each kind's own order for its colour.
  const kindCount = { class: 0, assignment: 0 };
  sessions.forEach((s) => kindCount[s.kind]++);
  const seen = { class: 0, assignment: 0 };
  const sessionNodes = sessions.map((s, i) => {
    const k = seen[s.kind]++;
    const t = kindCount[s.kind] > 1 ? k / (kindCount[s.kind] - 1) : 0.5;
    return {
      id: `s${i}`, kind: s.kind, order: (i + 0.5) / sessions.length,
      r: s.kind === "class" ? 6 : ASSIGNMENT_R.min,
      session: s,
      fill: d3.interpolateRgb(...COLORS[s.kind])(t),
      label: s.kind === "class" ? sessionName(s) : `${s.short}: ${s.title}`,
      short: s.short,
      scores: d3.sum(s.uses, (u) => u.count),
    };
  });

  const uses = (s) => s.uses.filter((u) => outcomeKind(u.name) !== "na");
  const totals = d3.rollup(sessions.flatMap(uses), (us) => d3.sum(us, (u) => u.count), (u) => u.name);
  const size = d3.scaleSqrt().domain([0, d3.max(totals.values()) ?? 1]).range([4, 30]);
  const outcomeNodes = [...totals].map(([name, count]) => ({
    id: `o:${name}`, kind: outcomeKind(name), name, count, r: size(count), label: nodeName(name),
  }));
  outcomeNodes.forEach((n) => (n.fill = COLORS[n.kind]));
  const hubs = Object.keys(HUB_NAMES).filter((kind) => outcomeNodes.some((n) => n.kind === kind))
    .map((kind) => ({
      id: `hub:${kind}`, kind, hub: true, r: HUB_R, fill: COLORS[kind], label: HUB_NAMES[kind],
      fx: HUB_AT[kind].x * VIEW.w, fy: HUB_AT[kind].y * VIEW.h,
    }));
  const nodes = [...sessionNodes, ...outcomeNodes, ...hubs];

  const width = d3.scaleSqrt().domain([1, d3.max(sessions.flatMap(uses), (u) => u.count) ?? 1]).range([0.6, 5]);
  const links = [
    ...sessions.flatMap((s, i) => uses(s).map((u) => ({ source: `s${i}`, target: `o:${u.name}`, count: u.count, w: width(u.count) }))),
    ...outcomeNodes.filter((n) => HUB_NAMES[n.kind]).map((n) => ({ source: n.id, target: `hub:${n.kind}`, hub: true, w: 1 })),
  ];

  const linkLayer = root.append("g").attr("class", "net-links");
  const nodeLayer = root.append("g").attr("class", "net-nodes");
  const labelLayer = root.append("g").attr("class", "net-labels"); // over every node and link, so nothing covers a name
  const link = linkLayer.selectAll("line").data(links).join("line")
    .attr("class", (d) => `net-link${d.hub ? " net-link--hub" : ""}`).attr("stroke-width", (d) => d.w);
  const node = nodeLayer.selectAll("g").data(nodes).join("g")
    .attr("class", (d) => `net-node net-node--${d.kind}${d.hub ? " net-node--hub" : ""}`)
    .attr("tabindex", 0);
  node.append("circle").attr("r", (d) => d.r).attr("fill", (d) => d.fill);
  node.append("title").text((d) => (d.hub ? `All ${d.label}`
    : d.name ? `${d.name} · scored ${d.count} time${d.count === 1 ? "" : "s"}`
      : `${d.label} · ${d.scores} score${d.scores === 1 ? "" : "s"}`));
  // Names: in the hubs and the assignments ("A1"), and beneath every LO/HC, on a halo so links don't run through them.
  node.filter((d) => d.hub).append("text").attr("class", (d) => `net-label net-label--hub net-label--on-${d.kind}`).text((d) => d.label);
  const inAssignment = node.filter((d) => d.kind === "assignment").append("text").attr("class", "net-label net-label--in").text((d) => d.short);
  // The LOs and HCs nodes go over everything, names included, so nothing covers them.
  const hubLayer = root.append("g").attr("class", "net-hubs");
  node.filter((d) => d.hub).each(function () { hubLayer.node().append(this); });
  const label = labelLayer.selectAll("text").data(nodes.filter((d) => d.name)).join("text")
    .attr("class", (d) => `net-label net-label--outcome net-label--${d.kind}`).text((d) => d.label);

  // Pointing at (or focusing) a node picks out its links and neighbours.
  const neighbours = (d) => new Set(links.filter((l) => l.source === d || l.target === d).flatMap((l) => [l.source, l.target]));
  node.on("pointerenter focus", (e, d) => {
    const near = neighbours(d);
    node.classed("is-faded", (n) => !near.has(n) && n !== d);
    label.classed("is-faded", (n) => !near.has(n) && n !== d);
    link.classed("is-faded", (l) => l.source !== d && l.target !== d);
  }).on("pointerleave blur", () => {
    node.classed("is-faded", false);
    label.classed("is-faded", false);
    link.classed("is-faded", false);
  });

  const simulation = d3.forceSimulation(nodes)
    .force("link", d3.forceLink(links).id((d) => d.id).distance((l) => (l.hub ? 90 : 70)).strength((l) => (l.hub ? 0.08 : 0.15)))
    .force("charge", d3.forceManyBody().strength(-70))
    // An LO/HC keeps room around it for its name beneath.
    .force("collide", d3.forceCollide(room))
    // Some linearity: classes and assignments drawn towards their place in the semester, on two lines.
    .force("x", d3.forceX((d) => (d.order !== undefined ? 60 + d.order * (VIEW.w - 120) : (DRIFT[d.kind]?.x ?? 0.5) * VIEW.w))
      .strength((d) => (d.order !== undefined ? 0.5 : d.kind === "participation" ? 0.3 : DRIFT[d.kind] ? 0.06 : 0.02)))
    .force("y", d3.forceY((d) => (LINES[d.kind] ?? DRIFT[d.kind]?.y ?? 0.5) * VIEW.h)
      .strength((d) => (LINES[d.kind] !== undefined ? 0.35 : 0.04)))
    .on("tick", draw);

  /** How much room a node keeps around it: an LO/HC, room for its name beneath too. */
  function room(d) {
    return d.name ? Math.max(d.r + LABEL.size + 6, (d.label.length * LABEL.char) / 2 + 4) : d.r + 4;
  }

  function sizeAssignments(weightOf) {
    const assignments = nodes.filter((d) => d.kind === "assignment");
    const heaviest = d3.max(assignments, (d) => weightOf(d.session)) || 0;
    assignments.forEach((d) => {
      const w = Math.max(0, weightOf(d.session) || 0);
      d.r = heaviest ? ASSIGNMENT_R.min + (ASSIGNMENT_R.max - ASSIGNMENT_R.min) * Math.sqrt(w / heaviest) : ASSIGNMENT_R.min;
    });
    node.select("circle").attr("r", (d) => d.r);
    inAssignment.style("font-size", (d) => `${Math.max(10, Math.min(18, d.r * 0.6))}px`);
    simulation.force("collide").radius(room); // so it makes room for the new sizes
    if (reduceMotion) {
      simulation.tick(100);
      draw();
    } else simulation.alpha(0.3).restart();
  }

  function draw() {
    nodes.forEach((d) => {
      d.x = Math.max(d.r, Math.min(VIEW.w - d.r, d.x));
      d.y = Math.max(d.r, Math.min(VIEW.h - d.r, d.y));
    });
    link.attr("x1", (d) => d.source.x).attr("y1", (d) => d.source.y).attr("x2", (d) => d.target.x).attr("y2", (d) => d.target.y);
    node.attr("transform", (d) => `translate(${d.x},${d.y})`);
    label.attr("x", (d) => d.x).attr("y", (d) => d.y + d.r + LABEL.size / 2 + 3);
  }

  if (reduceMotion) {
    simulation.stop().tick(300);
    draw();
  }

  const toView = (e) => new DOMPoint(e.sourceEvent.clientX, e.sourceEvent.clientY).matrixTransform(svg.getScreenCTM().inverse());
  node.call(d3.drag()
    .on("start", (e, d) => {
      if (!reduceMotion) simulation.alphaTarget(0.2).restart();
      [d.fx, d.fy] = [d.x, d.y];
    })
    .on("drag", (e, d) => {
      const p = toView(e);
      [d.fx, d.fy] = [p.x, p.y];
      if (reduceMotion) { [d.x, d.y] = [p.x, p.y]; draw(); }
    })
    .on("end", (e, d) => {
      simulation.alphaTarget(0);
      if (!d.hub) [d.fx, d.fy] = [null, null]; // the LOs and HCs nodes stay where they're dropped
    }));

  return { stop: () => simulation.stop(), sizeAssignments };
}
