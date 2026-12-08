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
| `index.html` | About this Resource, the landing page (also opened from the logo): the team photo and credits, and a link through to Faculty Overview |
| `faculty-overview.html` | Faculty Overview: a section's score export loaded in the browser, its semester on a timeline, and its model's diagram filled with a typical (median or average) student's scores |
| `understanding.html` | Understanding Grading Models: scrolling stories for each model, drawn as stacked bins |
| `calculations.html` | Calculations with Grading Models: an editable example course, worked through as bins |
| `try-it-yourself.html` | Simulate a Class: both models' diagrams (bins, or ring diagrams) above a timeline where the whole course is edited |
| `course-models-by-college.html` | Model Use at Minerva: a stream graph of each college's courses per model |
| `css/styles.css` | All styling, including brand tokens and chart colours |
| `js/data.js` | The example courses and presets |
| `js/store.js` | Editable state for an example course, and the rules for editing it |
| `js/grading.js` | Pure grade calculations for both models |
| `js/formula.js` | The calculation written out under each diagram  |
| `js/scenes.js` | One layout "frame" per scroll step, for both the bin and the original diagrams |
| `js/chart.js` | Draws a frame in SVG and animates between frames (D3) |
| `js/pool.js` | Floating score pool frames (scattered, gathered into circles, or laid in a row) |
| `js/timeline.js` | The editable semester timeline (and, on Simulate a Class, its sessions) |
| `js/weights.js`, `js/multipliers.js` | Draggable weight bars and CO multipliers |
| `js/popover.js` | Small edit panels |
| `js/ring.js` | Dragging the weights around a ring diagram's ring |
| `js/saved-example.js` | An example saved on Simulate a Class, used by Understanding and Calculations in this browser |
| `js/origin-key.js` | The key to where a diagram's scores came from (on Simulate a Class) |
| `js/suggest.js`, `js/catalog.js`, `LOs.csv` | Suggestions while typing; Minerva's LOs (`kind,code,name` per row, names camel-cased) |
| `js/guide.js` | Step-through guides that point at the features they explain (the "?" on Simulate a Class) |
| `js/main.js` | Calculations pages: wires scroll steps, charts and controls to the store |
| `js/understanding.js` | Understanding pages: which scene each scroll step shows |
| `js/try.js` | Simulate a Class page |
| `js/faculty.js` | Faculty Overview: loads a section's score export (read in the browser only, never saved or sent); lists the model's categories (asking for the AT model's percentages), and draws its diagram for a typical student, with the present grade and letter, the origin key, the share bars and the animations |
| `js/course-csv.js` | Reads a course's structure (classes, assignments, LO/HCs scored), score summaries and a typical student's scores out of a score export; students are only counted, never kept |
| `js/course-timeline.js` | A loaded course's semester so far, read only: each class's median and average (with their lines across the semester), each assignment's LO/HCs with their share of students, average and median, and histograms on hover |
| `data/letter-grades.json` | Course score (lower bound) to letter grade and grade points |
| `grade-diagram-handoff.md` | The grade diagram (Simulate a Class's panel, read only and still) written up as one spec for another LLM to build into a Chrome extension: data format, calculations, geometry, styles, and how they fit together |
| `js/course-catalog.js`, `data/S26_course_summary.json` | The semester's course structures (grading model, assignments and multipliers, COs with their LOs/HCs and weights), paired with a loaded export by course code |
| `js/outcomes.js` | Which outcome names are LOs (course-code prefix), HCs, class participation (neither) or NA |
| `js/outcome-network.js` | A loaded course's LO/HC use as a force-directed network of classes, assignments, LOs and HCs |
| `js/colleges.js` | Model Use at Minerva: the stream graph, its data and table |
| `js/variants.js` | Simulate a Class: frames for the other ways of drawing the grade (ring diagrams), and each origin's contributions |

To change the default example, edit `js/data.js` (the Understanding page uses `explainer` there); equations and results update automatically.
To add a step to the Calculations page, add an `<article class="step">` in `calculations.html` and a frame in `js/scenes.js`.
