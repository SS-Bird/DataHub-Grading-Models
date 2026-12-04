// An example course set up on Simulate a Class, saved in this browser so the Understanding and Calculations pages
// can use it in place of their own. Kept until it's replaced or the reader goes back to the original example.

const KEY = "datahub.example";

export function saveExample(course) {
  localStorage.setItem(KEY, JSON.stringify(course));
}

/** The saved course, or null (none saved, or storage unavailable or unreadable). */
export function savedExample() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/** `presets` with the saved course first (so it's the one shown, and the one a reset goes back to), if there is one. */
export function withSaved(presets) {
  const course = savedExample();
  return course ? [{ id: "saved", name: "Your Example", course }, ...presets] : presets;
}

/**
 * Show the page's `.saved-banner` while a saved example is in use; its button forgets it and reloads the page with
 * the original example.
 */
export function showSavedBanner() {
  const banner = document.querySelector(".saved-banner");
  if (!banner || !savedExample()) return;
  banner.hidden = false;
  banner.querySelector("button")?.addEventListener("click", () => {
    localStorage.removeItem(KEY);
    location.reload();
  });
}
