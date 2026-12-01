// Step-by-step guides that point at the features they explain. A "?" button opens a small panel listing the guides;
// choosing one walks through its steps, each a short note beside the element it's about (outlined), with Back and
// Next to click through. `guides` is [{ title, steps: [{ target: selector, text }] }]; a step whose target isn't on
// screen (a model that's hidden, say) is skipped. Escape, or the note's ×, ends a guide.

const GAP = 14; // between an element and its note

export function createGuide(button, guides) {
  const menu = document.createElement("div");
  menu.className = "guide-menu";
  menu.hidden = true;
  menu.setAttribute("role", "menu");
  menu.innerHTML = `<p class="guide-menu__title">Guides</p>${guides.map((g, i) => `<button type="button" role="menuitem" data-guide="${i}">${g.title}</button>`).join("")}`;
  button.after(menu);
  button.setAttribute("aria-haspopup", "menu");
  button.setAttribute("aria-expanded", "false");

  const ring = document.createElement("div");
  ring.className = "guide-ring";
  const note = document.createElement("div");
  note.className = "guide-note";
  note.setAttribute("role", "dialog");
  for (const el of [ring, note]) {
    el.hidden = true;
    document.body.append(el);
  }

  let steps = [];
  let at = 0;

  const visible = (el) => el && el.getBoundingClientRect().width > 0;
  const targetOf = (step) => [...document.querySelectorAll(step.target)].find(visible);

  function openMenu(open) {
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  }

  function start(guide) {
    openMenu(false);
    steps = guide.steps.filter((step) => targetOf(step));
    at = 0;
    if (steps.length) show();
  }

  function end() {
    ring.hidden = true;
    note.hidden = true;
    steps = [];
    button.focus();
  }

  function show() {
    const target = targetOf(steps[at]);
    if (!target) return end();
    target.scrollIntoView({ block: "nearest", behavior: "smooth" });
    note.innerHTML = `
      <p class="guide-note__text">${steps[at].text}</p>
      <div class="guide-note__nav">
        <span class="guide-note__count">${at + 1} / ${steps.length}</span>
        <button type="button" data-step="-1" ${at ? "" : "disabled"}>Back</button>
        <button type="button" data-step="1" class="guide-note__next">${at < steps.length - 1 ? "Next" : "Done"}</button>
      </div>
      <button type="button" class="guide-note__close" aria-label="Close the guide">×</button>`;
    ring.hidden = false;
    note.hidden = false;
    place(target);
    // Placed again once any scrolling has settled.
    setTimeout(() => !note.hidden && place(target), 400);
    note.querySelector(".guide-note__next").focus({ preventScroll: true });
  }

  /** Outline the element, and put the note beneath it (or above, if there's no room), its arrow pointing at it. */
  function place(target) {
    const box = target.getBoundingClientRect();
    Object.assign(ring.style, { left: `${box.left + scrollX - 6}px`, top: `${box.top + scrollY - 6}px`, width: `${box.width + 12}px`, height: `${box.height + 12}px` });
    const n = note.getBoundingClientRect();
    const below = box.bottom + GAP + n.height < innerHeight || box.top - GAP - n.height < 0;
    const left = Math.min(Math.max(8, box.left + box.width / 2 - n.width / 2), innerWidth - n.width - 8);
    note.classList.toggle("is-above", !below);
    note.style.left = `${left + scrollX}px`;
    note.style.top = `${(below ? box.bottom + GAP : box.top - GAP - n.height) + scrollY}px`;
    note.style.setProperty("--arrow", `${Math.min(Math.max(16, box.left + box.width / 2 - left), n.width - 16)}px`);
  }

  button.addEventListener("click", () => openMenu(menu.hidden));
  menu.addEventListener("click", (e) => {
    const choice = e.target.closest("[data-guide]");
    if (choice) start(guides[choice.dataset.guide]);
  });
  note.addEventListener("click", (e) => {
    if (e.target.closest(".guide-note__close")) return end();
    const step = e.target.closest("[data-step]");
    if (!step) return;
    const next = at + Number(step.dataset.step);
    if (next >= steps.length) return end();
    at = Math.max(0, next);
    show();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!note.hidden) end();
    else if (!menu.hidden) openMenu(false);
  });
  document.addEventListener("pointerdown", (e) => {
    if (!menu.hidden && !menu.contains(e.target) && !button.contains(e.target)) openMenu(false);
  });
  addEventListener("resize", () => !note.hidden && place(targetOf(steps[at])));
}
