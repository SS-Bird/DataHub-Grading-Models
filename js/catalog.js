// Minerva's LOs and HCs, for suggestions when naming one: read from LOs.csv, one per row as `course,lo,title`
// (a header row first): the course code (SS154), the name camel-cased (TimeSeriesAnalysis), and the course's title
// (quoted when it holds a comma). A name is shown with a "#" before it.

const SOURCE = "LOs.csv";

let catalog = null;

/** One CSV row's cells, allowing quoted cells (with commas inside). */
const cells = (line) => [...line.matchAll(/"([^"]*)"|([^,]*)(?:,|$)/g)].map((m) => (m[1] ?? m[2] ?? "").trim()).slice(0, 3);

/** Every LO and HC: { course, name, title, tag } (tag is the name as shown: "#TimeSeriesAnalysis"). Loaded once. */
export function loadCatalog() {
  catalog ??= fetch(SOURCE)
    .then((response) => (response.ok ? response.text() : ""))
    .then((text) => text.split(/\r?\n/).slice(1)
      .map(cells)
      .filter(([course, name]) => course && name)
      .map(([course, name, title = ""]) => ({ course, name, title, tag: `#${name}` })))
    .catch(() => []);
  return catalog;
}

/**
 * The entries matching what was typed: every word typed must appear in the entry's course code, its name or its
 * course's title ("ss154", "time series", "#TimeSer", "ss154 time", "econometrics"). Names starting with what was
 * typed come first, then those whose course code does.
 */
export function searchCatalog(entries, query) {
  const words = query.toLowerCase().replace(/#/g, "").split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const squash = (text) => text.toLowerCase().replace(/[\s#-]/g, "");
  const hits = entries.filter((e) => words.every((w) => squash(e.course).includes(w) || squash(e.name).includes(w) || e.title.toLowerCase().includes(w)));
  const typed = words.join("");
  const rank = (e) => (squash(e.name).startsWith(typed) ? 0 : squash(e.course).startsWith(typed) ? 1 : 2);
  return hits.sort((a, b) => rank(a) - rank(b) || a.course.localeCompare(b.course) || a.name.localeCompare(b.name));
}
