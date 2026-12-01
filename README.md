# Course Grading Models

Scrolling explainer of the Assessment Type Model and the CO Model.

## Run locally

ES modules need to be served over HTTP (opening `index.html` directly won't work):

```sh
python3 -m http.server 8001
```

Then open http://localhost:8001

## Structure

| File | Responsibility |
| --- | --- |
| `index.html` | About this Resource, the landing page (also opened from the logo): the team photo and credits |
| `understanding.html` | Understanding Grading Models: scrolling stories for each model, drawn as stacked bins |
| `calculations.html` | Calculations with Grading Models: an editable example course, worked through as bins |
| `try-it-yourself.html` | Try It Yourself: both models' diagrams (bins, or ring diagrams) above a timeline where the whole course is edited |
| `course-models-by-college.html` | Model Use at Minerva: a stream graph of each college's courses per model |
| `diagram-options.html` | Diagram Options (under Old versions): the ways of drawing the grade diagram that were compared; Option 1 became the main diagram |
| `understanding-original.html`, `calculations-original.html` | Earlier versions of the first two pages (areas instead of bins), under "Old versions" |
| `css/styles.css` | All styling, including brand tokens and chart colours |
| `js/data.js` | The example courses and presets |
| `js/store.js` | Editable state for an example course, and the rules for editing it |
| `js/grading.js` | Pure grade calculations for both models |
| `js/formula.js` | The calculation written out under each diagram (original Calculations page) |
| `js/scenes.js` | One layout "frame" per scroll step, for both the bin and the original diagrams |
| `js/chart.js` | Draws a frame in SVG and animates between frames (D3) |
| `js/pool.js` | Floating score pool frames (scattered, gathered into circles, or laid in a row) |
| `js/timeline.js` | The editable semester timeline (and, on Try It Yourself, its sessions) |
| `js/weights.js`, `js/multipliers.js` | Draggable weight bars and CO multipliers |
| `js/popover.js` | Small edit panels |
| `js/ring.js` | Dragging the weights around a ring diagram's ring |
| `js/saved-example.js` | An example saved on Try It Yourself, used by Understanding and Calculations in this browser |
| `js/origin-key.js` | The key to where a diagram's scores came from (shared by Try It Yourself and Diagram Options) |
| `js/suggest.js`, `js/catalog.js`, `LOs.csv` | Suggestions while typing; Minerva's COs and LOs (`kind,code,name` per row, LO names camel-cased) |
| `js/guide.js` | Step-through guides that point at the features they explain (the "?" on Try It Yourself) |
| `js/main.js` | Calculations pages: wires scroll steps, charts and controls to the store |
| `js/understanding.js` | Understanding pages: which scene each scroll step shows |
| `js/try.js` | Try It Yourself page |
| `js/colleges.js` | Model Use at Minerva: the stream graph, its data and table |
| `js/variants.js` | Diagram Options: frames for each way of drawing the grade (histogram, two stacked bars, radius-by-score pie) |
| `js/diagram-options.js` | Diagram Options page: wires each option's buttons, weight controls and charts |

To change the default example, edit `js/data.js` (the Understanding page uses `explainer` there); equations and results update automatically.
To add a step to the Calculations page, add an `<article class="step">` in `calculations.html` and a frame in `js/scenes.js`.
