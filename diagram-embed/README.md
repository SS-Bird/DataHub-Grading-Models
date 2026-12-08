# Grade diagram (embeddable)

The grade diagram from Data Hub's **Simulate a Class** page, packaged to drop into another app, such as a Chrome extension. You give it a course; it draws that course in the Assessment Type Model, the CO Model, or both.

It is read only and still:
- There is no timeline.
- Nothing can be edited.
- Nothing animates.

Each model's panel has the same parts, styles and calculations as the site:
- the model's name and the present (or final) grade;
- each LO/HC's and each assignment's share of the grade;
- the bins, filled with the course's scores;
- the key to where the scores came from;
- each category's share beneath the bins.

Pointing at a score lights it up. Pointing at an origin in the key lights up its scores and shows what it carries.

## Files

| Path | What it is |
| --- | --- |
| `dist/grade-diagram.js` | The whole diagram as one ES module, with D3 inside it. It makes no network requests of its own. |
| `dist/grade-diagram.css` | Its styles. Everything is scoped to `.grade-diagram`, so nothing leaks into your page. |
| `example/` | A page that draws `example/course.json`: open it to see the diagram, and copy it as a starting point. |
| `src/` | The source: the entry module and stylesheet. The entry module draws with the site's own modules in `../js`. |
| `build.mjs` | Rebuilds `dist/` (and `example/course.json`) from the source. |

To use the diagram you only need `dist/`. Treat it as built output: change `src/` (or the site's `js/`) and rebuild, rather than editing `dist/`.

## Quick start

```html
<link rel="stylesheet" href="grade-diagram.css">
<div id="diagram"></div>
<script type="module">
  import { loadGradeDiagram } from "./grade-diagram.js";
  loadGradeDiagram(document.getElementById("diagram"), "https://…/course.json", { models: ["at", "co"] });
</script>
```

To see the example, serve this folder over HTTP and open `example/`. Opening the file directly won't work, because the page fetches `course.json`, and browsers block fetches from `file://` pages.

```sh
cd diagram-embed && python3 -m http.server 8002   # then open http://localhost:8002/example/
```

## API

`renderGradeDiagram(container, course, { models })`
- Draws `course` into `container`, emptying it first.
- `models` is `["at"]`, `["co"]` or `["at", "co"]`; the default is both. Two panels sit side by side when there's room, and stack when there isn't.
- Returns `{ destroy() }`. Call it before removing the diagram, to stop watching its size.
- Throws an `Error` saying what's wrong if the course doesn't fit the format below.

`loadGradeDiagram(container, url, { models, fetch })`
- Fetches the course as JSON from `url`, then draws it as above.
- `fetch` is passed on as the `fetch()` options, for example headers.
- Returns a promise of `{ destroy() }`, which rejects if the fetch or the course fails.

`checkCourse(course)`
- Checks a course without drawing it.
- Returns it with the optional parts filled in, or throws the same errors as above.

To redraw with new data, call `destroy()`, then render again.

## The course format

The course is one JSON object, in the same format as the site's example courses (`js/data.js`); see `example/course.json`. Scores are rubric scores from 0 to 5.

```jsonc
{
  // The semester in order. A session's type is one of assessmentTypes' ids.
  "sessions": [
    { "id": "c1", "type": "class", "name": "Class 1" },
    { "id": "a1", "type": "a1", "name": "Assignment 1" }
  ],
  // Every score so far: its session, the LO/HC it's on (a name used in outcomes' los), and its value.
  "scores": [
    { "id": "s1", "session": "c1", "lo": "LO 1", "score": 3 }
  ],
  // The assessment types.
  //   weight: the share of the grade in the Assessment Type Model (fractions adding up to 1).
  //   multiplier: how many times each of its scores counts in the CO Model.
  "assessmentTypes": [
    { "id": "class", "name": "In-Class Scores", "shortName": "Classes", "weight": 0.3, "multiplier": 1 },
    { "id": "a1", "name": "Assignment 1", "shortName": "A1", "weight": 0.7, "multiplier": 2 }
  ],
  // The Course Outcomes: each one's share of the grade in the CO Model (fractions adding up to 1), and its LO/HCs.
  "outcomes": [
    { "id": "co1", "name": "CO 1", "weight": 1, "los": ["LO 1"] }
  ],
  // Optional. Short names for long LO/HC names, used where room is tight.
  "loShort": { "LO 1": "LO 1" },
  // Optional. The Assessment Type Model's broader groups of types.
  "groups": [{ "id": "in-class", "name": "In-Class", "types": ["class"] }]
}
```

Things to know:
- **Sessions without scores** are still to come. When every session has a score, the grade is labelled "Final grade"; otherwise it's "Present grade".
- **A score on an LO/HC that's in no outcome's `los`** counts in the Assessment Type Model but not in the CO Model.
- **Names are drawn as text, never as markup**, so data fetched from elsewhere can't inject HTML.

## In a Chrome extension

- **No remote code.** Manifest V3 doesn't allow loading scripts from elsewhere. The site loads D3 from a CDN, but the bundle carries its own copy (D3 7.9.0), so `dist/grade-diagram.js` loads nothing remote.
- **Strict content security policy.** It works under the default extension policy (`script-src 'self'`). It needs no inline scripts, and it sets no inline `style="…"` attributes in markup. Colours are SVG `fill` attributes, or set through `element.style`, which the policy allows. `example/index.html` runs under a policy just as strict.
- **In an extension page** (a popup or side panel, say), include both files as in the quick start.
- **Injected into other sites' pages** with a content script, there are two steps:
  1. List `grade-diagram.js` and `grade-diagram.css` under `web_accessible_resources`, and import the module with `chrome.runtime.getURL`.
  2. Draw into a shadow root, with the stylesheet linked inside it, so the host page's CSS can't reach the diagram:

     ```js
     const host = document.createElement("div");
     const shadow = host.attachShadow({ mode: "open" });
     shadow.innerHTML = `<link rel="stylesheet" href="${chrome.runtime.getURL("grade-diagram.css")}"><div></div>`;
     document.body.append(host);
     const { renderGradeDiagram } = await import(chrome.runtime.getURL("grade-diagram.js"));
     renderGradeDiagram(shadow.lastElementChild, course);
     ```
- **Fonts.** The site uses Minerva's brand fonts where they're installed, and otherwise Helvetica Neue, Helvetica or Arial. The diagram does the same, and loads no font files.

## Rebuilding

From this folder:

```sh
npm install
npm run build
```

`build.mjs` bundles `src/grade-diagram.js`, with the site's modules and D3, into `dist/grade-diagram.js`. It copies the stylesheet, and rewrites `example/course.json` from the site's mid-semester example. The build fails rather than produce a bundle that would fetch code from the network.

Rebuild after changing anything the diagram draws with, so the package stays in step with the site. That means `src/`, or the site's `js/chart.js`, `js/scenes.js`, `js/grading.js`, `js/variants.js`, `js/origin-key.js`, `js/shares.js` or `js/palette.js`.
