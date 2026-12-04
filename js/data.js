// Example courses used throughout the explainer, with plain names (LO 1, CO 1, A1, …).
// Sessions without scores are still to come. `presets` are offered as starting points; the first is the default.

const classes = (from, to) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ id: `c${from + i}`, type: "class", name: `Class ${from + i}` }));

const partWay = {
  code: "LA111",

  // The semester in order. A class holds one score; an assignment holds several.
  sessions: [
    ...classes(1, 3),
    { id: "a1", type: "a1", name: "Assignment 1" },
    ...classes(4, 9),
    { id: "a2", type: "a2", name: "Assignment 2" },
    ...classes(10, 15),
    { id: "a3", type: "a3", name: "Assignment 3" },
  ],

  // Rubric scores (0–5) received so far.
  scores: [
    { id: "s1", session: "c1", lo: "LO 1", score: 2 },
    { id: "s2", session: "c2", lo: "LO 3", score: 4 },
    { id: "s3", session: "c3", lo: "LO 1", score: 2 },
    { id: "s4", session: "a1", lo: "LO 1", score: 3 },
    { id: "s5", session: "a1", lo: "LO 3", score: 4 },
    { id: "s6", session: "a1", lo: "LO 4", score: 4 },
  ],

  // Assessment Type Model: share of the course grade per type.
  // CO Model: how many times each score from this type is counted.
  assessmentTypes: [
    { id: "class", name: "In-Class Scores", shortName: "Classes", weight: 0.3, multiplier: 1 },
    { id: "a1", name: "Assignment 1", shortName: "A1", weight: 0.15, multiplier: 2 },
    { id: "a2", name: "Assignment 2", shortName: "A2", weight: 0.25, multiplier: 3 },
    { id: "a3", name: "Assignment 3", shortName: "A3", weight: 0.3, multiplier: 4 },
  ],

  // Assessment Type Model: the broader groups the types sit in.
  groups: [
    { id: "in-class", name: "In-Class", types: ["class"] },
    { id: "assignments", name: "Assignments", types: ["a1", "a2", "a3"] },
  ],

  // CO Model: course outcomes, their share of the grade, and their LOs/HCs.
  outcomes: [
    { id: "expression", name: "CO 1", weight: 0.6, los: ["LO 1", "LO 2"] },
    { id: "grammar", name: "CO 2", weight: 0.4, los: ["LO 3", "LO 4"] },
  ],

  // Short LO names for tight spaces (none needed: the names are short already).
  loShort: {},
};

/** Number scores s1, s2, … from [session, LO, score] rows. */
const scores = (rows) => rows.map(([session, lo, score], i) => ({ id: `s${i + 1}`, session, lo, score }));

const finished = {
  ...partWay,
  scores: scores([
    ["c1", "LO 1", 2], ["c2", "LO 3", 4], ["c3", "LO 1", 2],
    ["a1", "LO 1", 3], ["a1", "LO 3", 4], ["a1", "LO 4", 4],
    ["c4", "LO 4", 3], ["c5", "LO 2", 4], ["c6", "LO 1", 3],
    ["c7", "LO 3", 2], ["c8", "LO 2", 4], ["c9", "LO 2", 3],
    ["a2", "LO 2", 5], ["a2", "LO 4", 3], ["a2", "LO 3", 3], ["a2", "LO 1", 4],
    ["c10", "LO 1", 4], ["c11", "LO 2", 3], ["c12", "LO 3", 3],
    ["c13", "LO 4", 4], ["c14", "LO 1", 2], ["c15", "LO 3", 3],
    ["a3", "LO 3", 2], ["a3", "LO 2", 4], ["a3", "LO 4", 4], ["a3", "LO 1", 4],
  ]),
  assessmentTypes: partWay.assessmentTypes.map((t) => (t.id === "a3" ? { ...t, multiplier: 5 } : t)),
  outcomes: partWay.outcomes.map((o) => ({ ...o, weight: { expression: 0.7, grammar: 0.3 }[o.id] })),
};

// A finished course where the models disagree by over half a grade: middling class scores, mostly on
// CO 1 LOs, and strong assignments, mostly on CO 2 LOs. Assignments carry 70% in the AT model;
// in the CO model CO 1 carries 70%, and it is fed mainly by class scores.
const bigDifference = {
  ...partWay,
  scores: scores([
    ["c1", "LO 1", 2], ["c2", "LO 2", 2], ["c3", "LO 1", 3],
    ["a1", "LO 3", 4], ["a1", "LO 4", 4], ["a1", "LO 2", 2],
    ["c4", "LO 2", 2], ["c5", "LO 3", 3], ["c6", "LO 1", 3],
    ["c7", "LO 2", 2], ["c8", "LO 1", 3], ["c9", "LO 2", 3],
    ["a2", "LO 3", 4], ["a2", "LO 4", 4], ["a2", "LO 1", 3],
    ["c10", "LO 1", 2], ["c11", "LO 2", 2], ["c12", "LO 4", 3],
    ["c13", "LO 1", 2], ["c14", "LO 2", 3], ["c15", "LO 1", 3],
    ["a3", "LO 3", 5], ["a3", "LO 4", 4], ["a3", "LO 3", 4],
  ]),
  outcomes: partWay.outcomes.map((o) => ({ ...o, weight: { expression: 0.7, grammar: 0.3 }[o.id] })),
};

export const presets = [
  { id: "part-way", name: "Typical Scores Mid-Semester", course: partWay },
  { id: "finished", name: "Typical Finished Class", course: finished },
  { id: "big-difference", name: "Large Final Grade Difference Between Models", course: bigDifference },
];

export const NUMBER_WORDS = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

/** The course with plain labels ("CO One", "LO One", …) in place of the example's names, for Simulate a Class. */
function plainLabels(course) {
  const rename = new Map(course.outcomes.flatMap((o) => o.los).map((lo, i) => [lo, `LO ${NUMBER_WORDS[i]}`]));
  return {
    ...course,
    scores: course.scores.map((s) => ({ ...s, lo: rename.get(s.lo) })),
    outcomes: course.outcomes.map((o, i) => ({ ...o, name: `CO ${NUMBER_WORDS[i]}`, los: o.los.map((lo) => rename.get(lo)) })),
    loShort: {},
  };
}

export const plainPresets = [
  ...presets.map((p) => ({ ...p, course: plainLabels(p.course) })),
  { id: "empty", name: "Empty", course: plainLabels({ ...partWay, scores: [] }) },
];

/* ---------- Understanding Grading Models page ---------- */

const poll = (n) => ({ id: `p${n}`, type: "poll", name: `Poll ${n}` });
const comment = (n) => ({ id: `k${n}`, type: "comment", name: `Class ${n} comment` });

// A finished course graded by medium: in-class polls and comments, then three assignments.
const explainer = {
  code: "Example",
  sessions: [
    poll(1), comment(1), poll(2), comment(2),
    { id: "essay", type: "essay", name: "Essay" },
    poll(3), comment(3), poll(4), comment(4),
    { id: "paper", type: "paper", name: "Research Paper" },
    poll(5), comment(5), poll(6), comment(6),
    { id: "final", type: "final", name: "Technical Interview" },
  ],
  scores: scores([
    ["p1", "LO 1", 3], ["k1", "LO 3", 1], ["p2", "LO 2", 3], ["k2", "LO 1", 4],
    ["essay", "LO 1", 3], ["essay", "LO 3", 3], ["essay", "LO 4", 1],
    ["p3", "LO 2", 4], ["k3", "LO 4", 0], ["p4", "LO 1", 3], ["k4", "LO 2", 4],
    ["paper", "LO 1", 4], ["paper", "LO 2", 4], ["paper", "LO 3", 3], ["paper", "LO 4", 3],
    ["p5", "LO 3", 4], ["k5", "LO 1", 4], ["p6", "LO 2", 0], ["k6", "LO 4", 4],
    ["final", "LO 1", 5], ["final", "LO 2", 4], ["final", "LO 3", 4], ["final", "LO 4", 4],
  ]),
  assessmentTypes: [
    // Polls and comments have as many scores as each other and the same weight, so every in-class score counts the same.
    { id: "poll", name: "Polls", shortName: "Polls", weight: 0.15, multiplier: 1 },
    { id: "comment", name: "Class Comments", shortName: "Comments", weight: 0.15, multiplier: 1 },
    { id: "essay", name: "Essay", shortName: "Essay", weight: 0.15, multiplier: 2 },
    { id: "paper", name: "Research Paper", shortName: "Paper", weight: 0.25, multiplier: 3 },
    { id: "final", name: "Technical Interview", shortName: "Interview", weight: 0.3, multiplier: 4 },
  ],
  groups: [
    { id: "in-class", name: "In-Class", types: ["poll", "comment"] },
    { id: "assignments", name: "Assignments", types: ["essay", "paper", "final"] },
  ],
  outcomes: [
    { id: "technical", name: "CO 1", weight: 0.6, los: ["LO 1", "LO 2"] },
    { id: "testing", name: "CO 2", weight: 0.4, los: ["LO 3", "LO 4"] },
  ],
  loShort: {},
};

export const explainerPresets = [{ id: "explainer", name: "Example", course: explainer }];

// The same course for the Diagram Options page (under Old versions), its assignments simply numbered (polls and comments keep their names).
const ASSIGNMENT_NAMES = { essay: "Assignment 1", paper: "Assignment 2", final: "Assignment 3" };
const ASSIGNMENT_SHORT = { essay: "Asgmt 1", paper: "Asgmt 2", final: "Asgmt 3" }; // in labels
export const optionPresets = [{
  id: "options", name: "Example", course: {
    ...explainer,
    sessions: explainer.sessions.map((s) => (ASSIGNMENT_NAMES[s.id] ? { ...s, name: ASSIGNMENT_NAMES[s.id] } : s)),
    assessmentTypes: explainer.assessmentTypes.map((t) => (ASSIGNMENT_NAMES[t.id] ? { ...t, name: ASSIGNMENT_NAMES[t.id], shortName: ASSIGNMENT_SHORT[t.id] } : t)),
  },
}];

// Early in the semester: a good essay, but a couple of poor in-class scores (and two middling ones)
// pull the grade so far down to 2.78.
export const earlySemester = scores([
  ["p1", "LO 1", 2], ["k1", "LO 3", 1], ["p2", "LO 2", 3], ["k2", "LO 1", 2],
  ["essay", "LO 1", 4], ["essay", "LO 3", 4], ["essay", "LO 4", 5],
]);

// Plenty of CO 1 scores, but only a couple of poor ones in CO 2.
const testingLOs = explainer.outcomes.find((o) => o.id === "testing").los;
export const sparseOutcome = [
  ...explainer.scores.filter((s) => !testingLOs.includes(s.lo)),
  { id: "b1", session: "k1", lo: "LO 3", score: 1 },
  { id: "b2", session: "k3", lo: "LO 4", score: 2 },
];
