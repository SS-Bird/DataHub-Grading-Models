// Reads a course's structure out of a Forum score export (CSV or tab-separated). No DOM access here.
// The export has a row per score, with the student's details, grader, comment and score. Only the columns in COLUMNS
// are ever read: the rest (grader, comment and so on) are skipped as each row is read, and no row is kept. What comes back is the course's structure: its classes and assignments, in order, and how often each LO/HC
// was scored in each, with, for assignments, summaries of the scores (median and average) and the share of students
// scored on each LO/HC. Students are only counted, while the file is read (by ID, or by email or name where the
// export leaves the ID out); no student's details are kept. Forum writes "N/A" in a field with nothing in it: it's
// read as empty.

import { outcomeKind } from "./outcomes.js";

const COLUMNS = {
  section: "Section Title",
  courseTitle: "Course Title",
  courseCode: "Course Code",
  classTitle: "Class Title",
  classNumber: "Class Number",
  type: "Assessment Type",
  assignment: "Assignment Title",
  due: "Assignment Due Date",
  closing: "Assignment Closing Date",
  weight: "Weight",
  group: "Group Assignment",
  updated: "Updated Date", // only to place assignments among the classes
  score: "Score", // only for assignments' medians and averages
  student: "Student ID", // only to count the students scored in an assignment,
  email: "Student Email", // or, without an ID, by their email
  name: "Student Name", // or name
  hc: "HC Name",
  outcome: "Learning Outcome Name",
};
const REQUIRED = ["section", "classNumber", "type", "assignment", "weight", "outcome"];

// Assessment types of in-class grades: their scores belong to a class, even when the row names an assignment.
const CLASS_TYPES = ["preclass_assignment", "video", "poll", "general"];
const isClassType = (type) => CLASS_TYPES.includes(type.toLowerCase());

export class CourseFileError extends Error {}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** The middle of some numbers (the mean of the middle two, for an even count); null for none. */
function median(xs) {
  if (!xs.length) return null;
  const sorted = [...xs].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** The rows of a CSV (or tab-separated) text, one array of fields at a time; quoted fields may hold the delimiter, quotes ("") and line breaks. */
function* rows(text) {
  const firstLine = text.slice(0, text.indexOf("\n") >>> 0);
  const delimiter = firstLine.includes("\t") ? "\t" : ",";
  let field = "";
  let row = [];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field === "") quoted = true;
    else if (ch === delimiter) { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      yield row;
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    yield row;
  }
}

/** Counts of each score, 0 to 5 (a score between two is counted with the nearer). */
const histogram = (xs) => xs.reduce((counts, x) => { counts[Math.min(5, Math.max(0, Math.round(x)))]++; return counts; }, [0, 0, 0, 0, 0, 0]);

// Forum writes "2026-11-03 23:00:00+00:00": a "T" between the date and the time makes it a date every browser reads.
const time = (value) => {
  const t = Date.parse(value.replace(/^(\d{4}-\d\d-\d\d) (\d)/, "$1T$2"));
  return Number.isNaN(t) ? null : t;
};
const earliest = (a, b) => (a === null ? b : b === null ? a : Math.min(a, b));

/**
 * The course in `text`: { title, code, section, students (how many in the section), sessions, unplaced }. Each
 * session's `typical` is what a typical student got in it (see typicalClass and typicalAssignment). Sessions are in order: classes
 * ({ kind: "class", number, title, types, median, average, histogram, outcomes }) and assignments ({ kind: "assignment", title, due, multiplier,
 * group, median, average, students, outcomes }), with `outcomes` the LO/HC names scored in them and `uses` how:
 * { name, count } (how many scores), and for an assignment also `share` (of its students scored on it), `average`
 * and `median`. A session's `median` and `average` are over all its scores, comments without a score ("NA") left out
 * (null if none); a class's `histogram` counts its scores of each value, 0 to 5, as each use's does (with its median
 * and average), and its `scoredShare` is the share of the section given a score in it. `unplaced` counts in-class scores with no class to put them in. Throws CourseFileError if the file can't be read as one section's export.
 */
export function readCourse(text) {
  const lines = rows(text.replace(/^﻿/, ""));
  const header = lines.next().value?.map((h) => h.trim()) ?? [];
  const at = Object.fromEntries(Object.entries(COLUMNS).map(([key, name]) => [key, header.indexOf(name)]));
  const missing = REQUIRED.filter((key) => at[key] < 0).map((key) => COLUMNS[key]);
  if (missing.length) throw new CourseFileError(`This doesn't look like a course export: it has no ${missing.join(", ")} column${missing.length > 1 ? "s" : ""}.`);

  const sections = new Set();
  const classes = new Map();
  const assignments = new Map();
  const everyone = new Set(); // the section's students
  let unplaced = 0; // in-class scores without a class number or title
  let title = "";
  let code = "";

  for (const row of lines) {
    if (row.length === 1 && row[0].trim() === "") continue; // a blank line
    const get = (key) => {
      const value = at[key] < 0 ? "" : (row[at[key]] ?? "").trim();
      return /^n\/?a$/i.test(value) ? "" : value;
    };
    if (get("section")) sections.add(get("section"));
    title ||= get("courseTitle");
    code ||= get("courseCode");
    const outcome = get("outcome") || get("hc");
    const updated = time(get("updated"));

    const type = get("type");
    const student = get("student") || get("email") || get("name");
    if (student) everyone.add(student);
    const score = get("score") === "" ? NaN : Number(get("score")); // a comment without a score ("NA") is left out
    const scored = Number.isFinite(score);
    if (get("assignment") && !isClassType(type)) {
      const name = get("assignment");
      const a = assignments.get(name) ?? { kind: "assignment", title: name, due: null, multiplier: 1, group: false, outcomes: new Map(), scores: [], students: new Set(), hcs: { scores: [], students: new Set() }, seen: null };
      a.due ??= time(get("due")) ?? time(get("closing"));
      a.multiplier = Math.max(a.multiplier, Number(get("weight")) || 1);
      a.group ||= /^(yes|true|1)$/i.test(get("group"));
      a.seen = earliest(a.seen, updated);
      if (scored) a.scores.push(score);
      if (student) a.students.add(student);
      if (outcome) {
        const use = tally(a.outcomes, outcome);
        if (student) use.students.add(student);
        if (scored) {
          use.scores.push(score);
          if (student) use.perStudent.set(student, (use.perStudent.get(student) ?? 0) + 1);
          if (outcomeKind(outcome) === "hc") {
            a.hcs.scores.push(score);
            if (student) a.hcs.students.add(student);
          }
        }
      }
      assignments.set(name, a);
    } else if (get("classNumber") || get("classTitle")) {
      // Classes go by number; one without a number, by its title.
      const key = get("classNumber") ? Number(get("classNumber")) : get("classTitle");
      const c = classes.get(key) ?? { kind: "class", number: typeof key === "number" ? key : null, title: get("classTitle"), types: new Set(), outcomes: new Map(), scores: [], scoredTypes: [], students: new Set(), seen: null };
      c.title ||= get("classTitle");
      if (type) c.types.add(type);
      c.seen = earliest(c.seen, updated);
      if (scored) {
        c.scores.push(score);
        if (type) c.scoredTypes.push(type);
        if (student) c.students.add(student);
      }
      if (outcome) {
        const use = tally(c.outcomes, outcome);
        if (scored) use.scores.push(score);
      }
      classes.set(key, c);
    } else unplaced++;
  }

  if (sections.size > 1) {
    throw new CourseFileError(`This file holds ${sections.size} sections (${[...sections].join(", ")}). Export one section at a time, and load that.`);
  }
  if (!classes.size && !assignments.size) throw new CourseFileError("This file has no scores in it yet, so there's no course to show.");

  return {
    title,
    code,
    section: [...sections][0] ?? "",
    students: everyone.size,
    sessions: inOrder([...classes.values()], [...assignments.values()], everyone.size),
    unplaced,
  };
}

/** Count one more score on `name` in a session's LO/HCs; returns its tally. */
function tally(outcomes, name) {
  const use = outcomes.get(name) ?? { count: 0, scores: [], students: new Set(), perStudent: new Map() };
  use.count++;
  outcomes.set(name, use);
  return use;
}

/**
 * Classes by number, with each assignment after the last session before it was due. The export has no class dates,
 * so a class's date is when its first score was given; an assignment goes by its due date (or, without one, its
 * closing date), and one with neither that can be read goes at the end, `undated`, not on the line.
 */
function inOrder(classes, assignments, everyone) {
  // Tallies become plain summaries: the IDs and scores themselves go no further.
  const done = ({ seen, scores, students, hcs, scoredTypes, ...rest }) => {
    const typical = rest.types ? typicalClass(rest, scores, scoredTypes, students, everyone) : typicalAssignment(rest, hcs, everyone);
    const uses = [...rest.outcomes].map(([name, use]) => ({
      name,
      count: use.count,
      ...(rest.types ? {} : { share: students.size ? use.students.size / students.size : null }),
      average: mean(use.scores),
      median: median(use.scores),
      histogram: histogram(use.scores),
    }));
    return {
      ...rest,
      outcomes: uses.map((u) => u.name),
      uses,
      typical,
      ...(rest.types ? { types: [...rest.types], median: median(scores), average: mean(scores), histogram: histogram(scores), scoredShare: everyone ? students.size / everyone : 0 } : { median: median(scores), average: mean(scores), students: students.size }),
    };
  };
  // Classes without a number go by when they were graded, after the numbered ones.
  const byNumber = (a, b) => (a.number ?? Infinity) - (b.number ?? Infinity) || (a.seen ?? Infinity) - (b.seen ?? Infinity);
  const sessions = classes.sort(byNumber).map((c) => ({ ...c, at: c.seen }));
  const dated = assignments.map((a) => ({ ...a, at: a.due })).sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity));
  for (const a of dated) {
    if (a.at === null) sessions.push({ ...a, undated: true });
    else sessions.splice(sessions.findLastIndex((s) => s.at !== null && s.at <= a.at) + 1, 0, a);
  }
  return sessions.map(({ at, ...s }) => done(s));
}

const most = (xs) => {
  const counts = new Map();
  xs.forEach((x) => counts.set(x, (counts.get(x) ?? 0) + 1));
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};
const isMajority = (n, everyone) => n > everyone / 2;

/**
 * A typical student's score in a class, if most of the section was scored in it: { median, average, outcome, type },
 * the median and mean of its scores, on the LO/HC and of the assessment type scored most in it. Null otherwise.
 */
function typicalClass(c, scores, scoredTypes, students, everyone) {
  if (!scores.length || !isMajority(students.size, everyone)) return null;
  const outcome = most([...c.outcomes].flatMap(([name, use]) => use.scores.map(() => name)));
  return { median: median(scores), average: mean(scores), outcome, type: most(scoredTypes) };
}

/**
 * A typical student's scores in an assignment ([{ median, average, outcome }]): each LO/HC most of the section was
 * scored on, at its scores' median and mean, as many times as most of them were scored on it. If no HC was scored for
 * most of them, but most were scored on some HC, one score for the HCs together (outcome "HCs"), at all their scores'.
 */
function typicalAssignment(a, hcs, everyone) {
  const typical = [];
  let hcCounted = false;
  a.outcomes.forEach((use, name) => {
    const counts = [...use.perStudent.values()];
    let times = 0;
    while (isMajority(counts.filter((n) => n > times).length, everyone)) times++;
    if (times && outcomeKind(name) === "hc") hcCounted = true;
    for (let i = 0; i < times; i++) typical.push({ median: median(use.scores), average: mean(use.scores), outcome: name });
  });
  if (!hcCounted && hcs.scores.length && isMajority(hcs.students.size, everyone)) typical.push({ median: median(hcs.scores), average: mean(hcs.scores), outcome: "HCs" });
  return typical;
}
