// What kind of thing a "Learning Outcome Name" in a score export is. No DOM access here.
// An LO's name starts with its course's code ("#cs110-CodeReadability"); class participation is neither an LO nor an
// HC; "NA" (or "N/A", "None") marks a score with no outcome; anything else is an HC.

const COURSE_PREFIX = /^#?([a-z]+\d+[a-z]*)-/i;

/** An outcome's name without its "#" or course code ("#cs110-CodeReadability" → "CodeReadability"). */
export const shortOutcome = (name) => name.replace(COURSE_PREFIX, "").replace(/^#/, "");

/** The course an LO belongs to ("CS110"), or null for anything else. */
export const outcomeCourse = (name) => (outcomeKind(name) === "lo" ? name.match(COURSE_PREFIX)[1].toUpperCase() : null);

/** "lo", "hc", "participation" or "na". */
export function outcomeKind(name) {
  const plain = shortOutcome(name).toLowerCase().replace(/[^a-z/]/g, "");
  if (/^(na|n\/a|none)$/.test(plain)) return "na";
  if (/^(class)?participation$/.test(plain)) return "participation";
  return COURSE_PREFIX.test(name) ? "lo" : "hc";
}

/** The kinds in the order they're listed, with their names. */
export const KINDS = [
  { kind: "lo", name: "LOs" },
  { kind: "hc", name: "HCs" },
  { kind: "participation", name: "Class participation" },
  { kind: "na", name: "No outcome (NA)" },
];
