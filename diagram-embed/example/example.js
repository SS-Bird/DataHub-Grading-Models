// Draws the example course (course.json, beside this page) in both models.
import { loadGradeDiagram } from "../dist/grade-diagram.js";

loadGradeDiagram(document.getElementById("diagram"), "course.json", { models: ["at", "co"] })
  .catch((error) => {
    document.getElementById("diagram").textContent = error.message;
  });
