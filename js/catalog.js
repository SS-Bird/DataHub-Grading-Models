// Minerva's COs and LOs, for suggestions when naming one: read from LOs.csv, one per row as `kind,code,name`
// (a header row first): kind CO or LO, the course code (SS154), and the name — a CO's as written ("Econometrics and
// Economic Systems", quoted when it holds a comma), an LO's camel-cased (TimeSeriesAnalysis). An LO is shown with a "#".

const SOURCE = "LOs.csv";

let catalog = null;

/** One CSV row's cells, allowing quoted cells (with commas inside). */
const cells = (line) => [...line.matchAll(/"([^"]*)"|([^,]*)(?:,|$)/g)].map((m) => (m[1] ?? m[2] ?? "").trim()).slice(0, 3);

/** Every CO and LO: { kind, code, name, tag } (tag is the name as shown: "#TimeSeriesAnalysis" for an LO). Loaded once. */
export function loadCatalog() {
  catalog ??= fetch(SOURCE)
    .then((response) => (response.ok ? response.text() : ""))
    .then((text) => text.split(/\r?\n/).slice(1)
      .map(cells)
      .filter(([kind, code, name]) => (kind === "CO" || kind === "LO") && code && name)
      .map(([kind, code, name]) => ({ kind, code, name, tag: kind === "LO" ? `#${name}` : name })))
    .catch(() => []);
  return catalog;
}

/**
 * The entries of one kind ("CO" or "LO") matching what was typed: every word typed must appear in the entry's course
 * code or its name ("ss154", "time series", "#TimeSer", "ss154 time", "econometrics"). Names starting with what was
 * typed come first, then those whose code does.
 */
export function searchCatalog(entries, kind, query) {
  const words = query.toLowerCase().replace(/#/g, "").split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const squash = (text) => text.toLowerCase().replace(/[\s#-]/g, "");
  const hits = entries.filter((e) => e.kind === kind && words.every((w) => squash(e.code).includes(w) || squash(e.name).includes(w)));
  const typed = words.join("");
  const rank = (e) => (squash(e.name).startsWith(typed) ? 0 : squash(e.code).startsWith(typed) ? 1 : 2);
  return hits.sort((a, b) => rank(a) - rank(b) || a.code.localeCompare(b.code) || a.name.localeCompare(b.name));
}
