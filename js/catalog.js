// Minerva's LOs and HCs, for suggestions when naming one: read from LOs.csv, one per row as `course,name`
// (a header row first), with the name camel-cased (TimeSeriesAnalysis). A name is shown with a "#" before it.
// HCs are listed under the course "HC".

const SOURCE = "LOs.csv";

let catalog = null;

/** Every LO and HC: { course, name, tag } (tag is the name as shown: "#TimeSeriesAnalysis"). Loaded once. */
export function loadCatalog() {
  catalog ??= fetch(SOURCE)
    .then((response) => (response.ok ? response.text() : ""))
    .then((text) => text.split(/\r?\n/).slice(1)
      .map((line) => line.split(",").map((cell) => cell.trim()))
      .filter(([course, name]) => course && name)
      .map(([course, name]) => ({ course, name, tag: `#${name}` })))
    .catch(() => []);
  return catalog;
}

/**
 * The entries matching what was typed: every word typed must appear in the entry's course code or its name
 * ("ss154", "time series", "#TimeSer", "ss154 time"). Names starting with what was typed come first.
 */
export function searchCatalog(entries, query) {
  const words = query.toLowerCase().replace(/#/g, "").split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const squash = (text) => text.toLowerCase().replace(/[\s#]/g, "");
  const hits = entries.filter((e) => words.every((w) => e.course.toLowerCase().includes(w) || squash(e.name).includes(w)));
  const first = words.join("");
  return hits.sort((a, b) => Number(!squash(a.name).startsWith(first)) - Number(!squash(b.name).startsWith(first)) || a.name.localeCompare(b.name));
}
