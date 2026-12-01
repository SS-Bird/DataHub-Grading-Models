// Suggestions while typing in a text field: a list beneath the field of what `search(query)` finds
// ({ value, label, note }), picked with the pointer or the arrow keys and Enter. Picking one puts its `value` in the
// field and sends the field a "change" event, as if it had been typed and left. Escape closes the list.
// Fields are found by `selector` inside `container`, so fields drawn again later still get suggestions.

const LIMIT = 8;

export function attachSuggestions(container, selector, search) {
  const list = document.createElement("ul");
  list.className = "suggest";
  list.setAttribute("role", "listbox");
  list.hidden = true;
  document.body.append(list);
  let field = null;
  let items = [];
  let active = -1;

  function close() {
    list.hidden = true;
    field?.removeAttribute("aria-activedescendant");
    field?.setAttribute("aria-expanded", "false");
    items = [];
    active = -1;
  }

  function show(input) {
    field = input;
    field.setAttribute("aria-autocomplete", "list");
    items = search(input.value).slice(0, LIMIT);
    active = -1;
    if (!items.length) return close();
    list.innerHTML = items.map((item, i) => `
      <li id="suggest-${i}" role="option" data-i="${i}" aria-selected="false">
        <span class="suggest__label">${item.label}</span>${item.note ? `<span class="suggest__note">${item.note}</span>` : ""}
      </li>`).join("");
    const box = input.getBoundingClientRect();
    Object.assign(list.style, { left: `${box.left + window.scrollX}px`, top: `${box.bottom + window.scrollY + 4}px`, minWidth: `${box.width}px` });
    list.hidden = false;
    field.setAttribute("aria-expanded", "true");
  }

  function highlight(i) {
    active = i;
    list.querySelectorAll("li").forEach((li, j) => li.setAttribute("aria-selected", String(j === i)));
    if (i >= 0) field.setAttribute("aria-activedescendant", `suggest-${i}`);
  }

  function pick(i) {
    const input = field;
    input.value = items[i].value;
    close();
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }

  container.addEventListener("input", (e) => e.target.matches(selector) && show(e.target));
  container.addEventListener("focusin", (e) => e.target.matches(selector) && show(e.target));
  container.addEventListener("focusout", (e) => e.target === field && close());
  // Registered before the page's own keys, so Enter on a highlighted suggestion picks it rather than leaving the field.
  container.addEventListener("keydown", (e) => {
    if (e.target !== field || list.hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      highlight(e.key === "ArrowDown" ? Math.min(items.length - 1, active + 1) : Math.max(0, active - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      e.stopImmediatePropagation();
      pick(active);
    } else if (e.key === "Escape") {
      close();
    }
  });
  // Picked on pointer down, before the field loses focus (leaving it would save what was typed so far).
  list.addEventListener("pointerdown", (e) => {
    const li = e.target.closest("[data-i]");
    if (!li) return;
    e.preventDefault();
    pick(Number(li.dataset.i));
  });
}
