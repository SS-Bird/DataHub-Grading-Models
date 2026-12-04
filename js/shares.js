// How much of the grade each LO/HC and each assignment is responsible for, in either model, given the scores so far.
// Shared by Simulate a Class (beside its diagrams) and the bar graphs at the foot of the Calculations page.

import { contributions } from "./variants.js";
import { coModel } from "./grading.js";

/**
 * How much of the grade each assignment (and the in-class scores) is worth: in the Assessment Type Model, its preset
 * weight; in the CO Model, its scores' share of the grade so far.
 */
export function assignmentShares(model, course) {
  if (model === "co") return contributions("co", course).map((o) => ({ name: o.name, share: o.share }));
  const total = course.assessmentTypes.reduce((sum, t) => sum + t.weight, 0) || 1;
  return course.assessmentTypes.map((t) => ({ name: t.shortName, share: t.weight / total }));
}

/**
 * How much of the grade each LO/HC is responsible for, given the scores so far ({ name, share }, in the course's order).
 * In the Assessment Type Model, an LO/HC carries its scores' shares of their assessment types; in the CO Model, its
 * share of its CO, by how many of the CO's (multiplied) scores are its own. COs without scores yet don't count.
 */
export function loShares(model, course) {
  if (model === "at") return contributions("at", course).map((o) => ({ name: o.name, share: o.share }));
  const outcomes = coModel(course).outcomes;
  const scored = outcomes.filter((o) => o.scores.length).reduce((sum, o) => sum + o.weight, 0) || 1;
  return outcomes.flatMap((o) => o.los.map((lo) => ({ name: course.loShort[lo.id] ?? lo.id, share: lo.weight / scored })));
}


/**
 * What each score contributes to the grade (its copies counted with it): the average share and the smallest and
 * largest, or null without scores.
 */
export function scoreShares(model, course) {
  const shares = contributions(model, course).flatMap((o) => o.applications.map((a) => a.share));
  if (!shares.length) return null;
  return { average: shares.reduce((a, b) => a + b, 0) / shares.length, min: Math.min(...shares), max: Math.max(...shares) };
}
