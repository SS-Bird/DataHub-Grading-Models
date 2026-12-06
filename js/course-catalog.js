// The semester's course structures (data/S26_course_summary.json, one entry per course): each course's grading model,
// its assignments (with how many times their scores count in the CO model) and its Course Outcomes (with their LOs/HCs
// and, in the CO model, their weights). No DOM access here.
// A score export has a course's scores; this has the rest of its structure, including what hasn't been graded yet.

const SOURCE = "data/S26_course_summary.json";
const MODELS = { "course-objective": "co", "assessment-type": "at" };

let catalog = null;

/** Every course in the catalogue (an empty list if it can't be loaded), fetched once. */
export function loadCatalog() {
  catalog ??= fetch(SOURCE)
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`${SOURCE}: ${response.status}`))))
    .then((data) => Object.values(data).sort((a, b) => a.course_code.localeCompare(b.course_code)))
    .catch((error) => {
      console.error(error);
      return [];
    });
  return catalog;
}

/**
 * The catalogue's courses that may be the one with `code`: the course with exactly that code if there is one,
 * otherwise its sections ("CS110.01" for "CS110") or the course a section belongs to ("CS110" for "CS110.01").
 */
export function matchCourses(courses, code) {
  const c = code.trim().toLowerCase();
  if (!c) return [];
  const exact = courses.filter((x) => x.course_code.toLowerCase() === c);
  if (exact.length) return exact;
  return courses.filter((x) => {
    const k = x.course_code.toLowerCase();
    return k.startsWith(`${c}.`) || c.startsWith(`${k}.`);
  });
}

/** A Course Outcome's short name: "(Key Skills) Apply…" → "Key Skills", "#worldincontext: Analyze…" → "#worldincontext". */
function shortCO(name, n) {
  const bracketed = name.match(/^\(([^)]+)\)/);
  if (bracketed) return bracketed[1].trim();
  const tagged = name.match(/^(#\w+)\s*:/);
  if (tagged) return tagged[1];
  if (name === "Other") return "Other";
  return `CO ${n}`;
}

/**
 * A catalogue entry as the Faculty Overview uses it: { id, code, college, model ("co", "at" or null), assignments,
 * outcomes }. Assignments: { title, multiplier, group }, not counting the in-class grading entries (negative IDs).
 * Outcomes: { id, name, short, los, weight } for each CO with a name, LOs or weight; `weight` (a percentage) is null
 * where the course doesn't set one.
 */
export function structureOf(entry) {
  let n = 0;
  return {
    id: entry.id,
    code: entry.course_code,
    college: entry.college,
    model: MODELS[entry.grading_scheme] ?? null,
    assignments: Object.values(entry.assignment_dict)
      .filter((a) => a.id > 0)
      .map((a) => ({ title: a.title.trim(), multiplier: a.weight ?? 1, group: Boolean(a.group_assignment) })),
    // In ID order (the course's own), with "Other" (ID 0) last.
    outcomes: Object.values(entry.co_dict)
      .filter((co) => co.name.trim() || co.LO_names.length || co.weight > 0)
      .sort((a, b) => (a.id === 0) - (b.id === 0) || a.id - b.id)
      .map((co) => {
        const name = co.name.trim() || "Other";
        const participation = co.LO_names.length === 1 && /^#?(class)?participation$/i.test(co.LO_names[0]);
        return {
          id: co.id,
          name,
          short: participation ? "Participation" : shortCO(name, name === "Other" ? n : ++n),
          los: co.LO_names,
          weight: co.weight ?? null,
        };
      }),
  };
}
