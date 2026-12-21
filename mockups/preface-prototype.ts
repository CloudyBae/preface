function find(selector: string): HTMLElement;
function find<T extends HTMLElement>(selector: string, kind: new () => T): T;
function find(selector: string, kind: typeof HTMLElement = HTMLElement): HTMLElement {
  const element = document.querySelector(selector);
  if (!(element instanceof kind)) throw new Error("Missing prototype element: " + selector);
  return element;
}
const notice = (text: string) => (find(".message").textContent = text);
for (const box of document.querySelectorAll(".dates"))
  box.innerHTML =
    '<h2>Key dates</h2><div class="row"><span class="date">Jan 8, 2027</span><h3>API release</h3><p>Give Client A seven days to validate.</p><small>Confirmed · From TITLE-100</small></div><div class="row"><span class="date">Jan 15, 2027</span><h3>Client onboarding</h3><p>Begin automated catalog imports.</p><small>Confirmed · From TITLE-100</small></div>';
for (const box of document.querySelectorAll(".alert-slot"))
  box.innerHTML =
    '<div class="warning"><strong>Source updated · Review needed</strong><p>Client A requirements · v11 → v12</p><a href="#review">Review source update</a></div>';
const routes: Record<string, [string, string, string, string]> = {
  validate: [
    "TITLE-108",
    "Validate API",
    "Inherited from TITLE-100",
    "Verify compatibility before onboarding.",
  ],
  logging: [
    "TITLE-110",
    "Improve logging",
    "Project background",
    "No ticket-specific rationale.",
  ],
  epic: [
    "TITLE-100",
    "Client A onboarding",
    "Direct",
    "Prepare automated catalog imports.",
  ],
  future: [
    "TITLE-200",
    "Client B localization",
    "Target · Direct",
    "Support future regional releases.",
  ],
};
const ticketHTML = find("#ticket").innerHTML;
let reviewCaller: number | null = null,
  reviewRoute = "project",
  returnFocus = false;
document.addEventListener("click", (e) => {
  if (!(e.target instanceof Element)) return;
  const link = e.target.closest('a[href="#review"]');
  if (link && !link.closest("nav")) {
    reviewCaller = Array.from(
      document.querySelectorAll("article:not([hidden]) a"),
    ).indexOf(link);
    reviewRoute = location.hash.slice(1) || "project";
  } else if (link) {
    reviewCaller = null;
    reviewRoute = "project";
  }
});
find("#leave").addEventListener("click", () => {
  returnFocus = true;
  location.hash = reviewRoute;
});
function permissions() {
  const reader = find("#role", HTMLSelectElement).selectedIndex === 1;
  for (const control of document.querySelectorAll<HTMLElement>(
    'a[href="#author"],#product-actions,#global-create,#global-hint,#review button.primary,#review button[data-note*="native create"]',
  ))
    control.hidden = reader;
  find("#author form").hidden = reader;
  if (!document.querySelector("#reader-note")) {
    const note = document.createElement("p");
    note.id = "reader-note";
    note.textContent = "Product can add context and create Jira work.";
    find("#author .sheet").append(note);
  }
  find("#reader-note").hidden = !reader;
}
find("#role", HTMLSelectElement).addEventListener("change", permissions);
let sourceOrigin = "project";
let sourceTarget: string | null = null;
let restoreSourceFocus = false;
document.addEventListener("click", event => {
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>("a[data-source]");
  if (link) {
    sourceOrigin = location.hash.slice(1) || "project";
    sourceTarget = link.hash;
  }
  if (event.target.closest(".source-return")) {
    restoreSourceFocus = true;
    location.hash = sourceOrigin;
  }
});
function addSourceLinks(view: HTMLElement) {
  for (const details of view.querySelectorAll("details")) {
    if (details.nextElementSibling?.hasAttribute("data-source-links")) continue;
    const links = document.createElement("div");
    links.className = "actions";
    links.dataset.sourceLinks = "";
    const isPage = details.querySelector("summary")?.textContent.includes("Client A requirements");
    const destinations = isPage
      ? [["#source-page", "Open Confluence page"], ["#source-history", "View Confluence history"]]
      : [["#source-rollout", "Open external rollout plan"]];
    for (const [href, label] of destinations) {
      const anchor = document.createElement("a");
      anchor.href = href;
      anchor.textContent = label;
      anchor.dataset.source = "";
      links.append(anchor);
    }
    details.after(links);
  }
}
function display(focus: boolean) {
  const id = [
    "project",
    "sprint",
    "ticket",
    "review",
    "author",
    "source-page", "source-history", "source-rollout",
    ...Object.keys(routes),
  ].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "project";
  const module = routes[id] ? "ticket" : id;
  for (const view of document.querySelectorAll("article"))
    view.hidden = view.id !== module;
  if (module === "ticket" && routes[id]) {
    const [key, title, origin, why] = routes[id];
    find("#ticket").innerHTML =
      '<div class="rail"><small>' +
      key +
      " · Business context</small><h1>" +
      title +
      "</h1><h2>" +
      origin +
      "</h2><p>" +
      why +
      "</p>" +
      (["validate", "epic"].includes(id)
        ? "<div>" +
          find(".dates").innerHTML +
          "</div><h2>Decision · Confirmed</h2><p>Preserve v1 responses for existing consumers.</p><h2>Reference · Confirmed</h2><p>Rollout plan · External evidence from TITLE-100</p><details><summary>Inspect rollout plan</summary><p>Fictional external HTTPS reference · Client A onboarding</p><p>Client A validates the API between the January 8 release and January 15 onboarding.</p></details>"
        : "") +
      '<h2>Project objective · Confirmed</h2><p>Automate catalog matching for Client A.</p><a href="#project">Entire project</a></div>';
  } else if (module === "ticket") {
    find("#ticket").innerHTML = ticketHTML;
    find("#ticket .dates").innerHTML = find(".dates").innerHTML;
    find("#ticket .alert-slot").innerHTML = find(".alert-slot").innerHTML;
  }
  addSourceLinks(find("#" + module));
  permissions();
  for (const link of document.querySelectorAll<HTMLAnchorElement>("nav a")) {
    link.removeAttribute("aria-current");
    if (link.hash === "#" + module)
      link.setAttribute("aria-current", "page");
  }
  notice("");
  if (focus) {
    if (restoreSourceFocus) {
      restoreSourceFocus = false;
      const origin = Array.from(find("#" + module).querySelectorAll<HTMLAnchorElement>("a[data-source]")).find(link => link.hash === sourceTarget);
      if (origin) { origin.focus(); return; }
    }
    if (returnFocus) {
      returnFocus = false;
      const anchor =
        reviewCaller == null
          ? find('nav a[href="#project"]')
          : document.querySelectorAll<HTMLAnchorElement>("article:not([hidden]) a")[
              reviewCaller
            ];
      if (anchor) {
        anchor.focus();
        return;
      }
    }
    const heading = find("#" + module + " h1");
    heading.tabIndex = -1;
    heading.focus();
    window.scrollTo(0, 0);
  }
}
window.addEventListener("hashchange", () => display(true));
display(false);
for (const b of document.querySelectorAll<HTMLElement>("[data-note]"))
  b.addEventListener("click", () => notice(b.dataset.note ?? ""));
find("#global-create").addEventListener("click", () => {
  find("#global-hint").textContent =
    "Preview only. The new issue would already receive this objective. Product verifies the project without saving an association.";
});
function scope() {
  const field = find("#keys", HTMLInputElement);
  const mode = find("#work-scope", HTMLSelectElement).value;
  field.disabled = mode !== "linked";
  field.required = !field.disabled;
  const raw = field.value.trim();
  const valid =
    field.disabled || !!raw &&
    raw
      .split(",")
      .every((key) => /^(?:[A-Z][A-Z0-9_]*-)?[0-9]+$/i.test(key.trim()));
  field.setCustomValidity(
    valid ? "" : "Enter comma-separated issue keys or numeric IDs.",
  );
  field.setAttribute("aria-invalid", String(!valid));
  find("#scope").textContent = !valid
    ? "Enter keys like TITLE-100 or numeric IDs."
    : mode === "unlinked" ? "Only visible in Entire project until Product links work." : mode === "linked"
      ? "Applies to the listed work and its immediate children."
      : "Project-wide. Every issue in this project receives this background.";
}
find("#work-scope", HTMLSelectElement).addEventListener("change", scope);
find("#plan-create").addEventListener("click", () => {
  find("#plan-create").hidden = true;
  find("#plan-confirm").hidden = false;
});
find("#attach").addEventListener("click", () => {
  find("#planned-status").textContent = "Linked work · TITLE-301";
  find("#plan-confirm").hidden = true;
});
find("#skip-link").addEventListener("click", () => {
  find("#plan-confirm").hidden = true;
  find("#plan-create").hidden = false;
  find("#planned-status").textContent = "No work linked yet · preview issue TITLE-301 remains in Jira";
});
find("#keys", HTMLInputElement).addEventListener("input", scope);
scope();
find("#kind", HTMLSelectElement).addEventListener("change", () =>
  (find("#why").textContent =
    find("#kind", HTMLSelectElement).value === "Commitment"
      ? "Why does this date matter?"
      : "Why does this matter?"));
find("#src", HTMLSelectElement).addEventListener("change", () => {
  find("#source-input").innerHTML = [
    "",
    '<label>Confluence page ID<input required inputmode="numeric" pattern="[0-9]+" placeholder="e.g. 12345"></label><small>Use the number after /pages/ in the same-site URL. Saving establishes the current version as the shared baseline.</small>',
    '<label>External HTTPS URL<input type="url" required id="external-url" aria-describedby="url-error" placeholder="https://example.com/plan"></label><small>Project readers can see the link. The destination controls access.</small><p id="url-error" aria-live="polite"></p>',
  ][find("#src", HTMLSelectElement).selectedIndex];
});
find("#source-input").addEventListener("input", (e) => {
  if (!(e.target instanceof HTMLInputElement) || e.target.id !== "external-url") return;
  const input = e.target;
  let valid = false;
  try {
    const url = new URL(input.value);
    valid =
      url.protocol === "https:" &&
      !!url.hostname &&
      !url.username &&
      !url.password &&
      /^https:\/\/[^/]/i.test(input.value);
  } catch {}
  const error = valid
    ? ""
    : "Enter a full HTTPS URL without a username or password.";
  input.setCustomValidity(error);
  input.setAttribute("aria-invalid", String(!valid));
  find("#url-error").textContent = error;
});
find("form").addEventListener("submit", (e) => {
  e.preventDefault();
  notice("Preview complete. No entry was saved.");
});
