const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp, assertCreatedIssue, jiraResults }: import("./support.cts").Tools = require("./support.cts");

type Browser = ReturnType<Awaited<ReturnType<typeof openApp>>["session"]>;

function controlName(element: Element) {
  const labels = element.getAttribute("aria-labelledby")?.trim().split(/\s+/);
  const referenced = labels?.map(id => document.getElementById(id)?.textContent).join(" ").trim();
  return referenced || (element.getAttribute("aria-label") ?? (element instanceof HTMLElement ? element.innerText.trim() : ""));
}

function actionDestinations(nameOf: typeof controlName) {
  let anchorDestination: string | null = null;
  function recordAnchor(event: MouseEvent) {
    if (event.defaultPrevented || !(event.target instanceof Element)) return;
    const href = event.target.closest("a[href]")?.getAttribute("href");
    if (href == null) return;
    event.preventDefault();
    anchorDestination = href;
  }

  window.addEventListener("click", recordAnchor);
  try {
    const controls = document.querySelectorAll<HTMLElement>('button, a[href], [role="button"], [role="link"]');
    return Array.from(controls).flatMap(control => {
      if (!(control instanceof HTMLElement) || !control.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
          control.matches(":disabled") || control.closest("[inert]")) return [];
      const name = nameOf(control);
      if (control.hasAttribute("aria-pressed") && ["Entire project", "Active sprints"].includes(name)) return [];
      const container = control.closest('article, [role="article"]');
      const article = container ? nameOf(container) : "";
      document.getElementById("bridge-destination")?.remove();
      anchorDestination = null;
      control.click();
      const destination = document.getElementById("bridge-destination")?.textContent ?? anchorDestination;
      return [{ article, name, destination }];
    });
  } finally {
    window.removeEventListener("click", recordAnchor);
  }
}

async function inspectEngineerActions(browser: Browser, surface: string) {
  const actions: ReturnType<typeof actionDestinations> =
    JSON.parse(await browser("eval", "(" + actionDestinations.toString() + ")(" + controlName.toString() + ")"));
  assert.equal(await jiraResults(browser), null, surface + " offered native Jira creation");
  return actions;
}

function commitmentFields(nameOf: typeof controlName, title: string, why: string) {
  const controlsAndHeadings = 'a, button, [role="link"], [role="button"], h1, h2, h3, h4, h5, h6, [role="heading"]';
  const card = Array.from(document.querySelectorAll('article, [role="article"]'))
    .find(entry => nameOf(entry) === title);
  if (!card) return [];
  return Array.from(card.querySelectorAll<HTMLElement>("*"))
    .filter(element => element instanceof HTMLElement && element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
      !element.closest(controlsAndHeadings) && !element.querySelector(controlsAndHeadings) &&
      !element.innerText.includes(why) && !element.closest("p")?.innerText.includes(why))
    .flatMap(element => element.innerText.split("\n").map(line => line.trim()));
}

function calendarDay(text: string) {
  const date = text.match(/^(?:deadline\s*[:·]?\s*)?(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4}|(?:[a-z]+\.? \d{1,2}(?:st|nd|rd|th)?,?|\d{1,2}(?:st|nd|rd|th)? [a-z]+\.?) \d{4})(?=$|[\s,·])/i)?.[1];
  if (!date) return [];
  const instant = Date.parse(date.replace(/(?<=\d)(?:st|nd|rd|th)\b/gi, "") + " UTC");
  return Number.isNaN(instant) ? [] : [new Date(instant).toISOString().slice(0, 10)];
}

async function assertCommitmentMetadata(browser: Browser, title: string, why: string, expected: string) {
  const script = "(" + commitmentFields.toString() + ")(" +
    [controlName.toString(), JSON.stringify(title), JSON.stringify(why)].join(",") + ")";
  const fields: ReturnType<typeof commitmentFields> = JSON.parse(await browser("eval", script));
  assert.ok(fields.some(field => /\bDirect\b/i.test(field)), "Expected the saved commitment to apply directly");
  const labeled = fields.find(field => /^deadline\b/i.test(field));
  const candidates = labeled ? [labeled] : fields.flatMap(field => field.split("·").map(part => part.trim()));
  assert.deepEqual([...new Set(candidates.flatMap(calendarDay))], [expected], "Expected the card deadline " + expected);
}

test("Product confirms the new Jira link before the engineer sees its business reason", { timeout: 90000 }, async (t) => {
  const fixture = createForgeFixture();
  fixture.version = null;
  const title = "Audit export validation";
  const why = "The customer needs two weeks to validate the export.";
  const source = "https://example.com/private-validation-details";
  const deadline = "2027-01-08";
  const issueKey = "DEMO-2";
  const jiraDestination = "/browse/" + issueKey;
  const { session, origin } = await openApp(t, fixture);
  const product = session("product");
  const engineer = session("engineer");

  await product("open", origin);
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("find", "role", "button", "click", "--name", "Add context");
  await product("find", "label", "Type", "click");
  await product("select", ":focus", "Commitment");
  await product("find", "label", "Applies to", "click");
  await product("select", ":focus", "--by", "label", "No work linked yet");
  await product("find", "label", "Title", "fill", title);
  await product("find", "label", "Why it matters", "fill", why);
  await product("find", "label", "Relevant date", "fill", deadline);
  await product("find", "label", "Or external HTTPS link", "fill", source);
  await product("find", "role", "button", "click", "--name", "Save context");
  await product("wait", "--text", title);
  await product("reload");
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", title);
  const saved = await product("find", "role", "article", "text", "--name", title, "--exact");
  assert.ok(saved.includes("Commitment"));
  assert.match(saved, /Audit export validation/);
  assert.match(saved, /No work linked yet/);
  assert.match(saved, /The customer needs two weeks to validate the export\./);
  await product("find", "role", "button", "click", "--name", "Active sprints");
  await product("wait", "--text", "DEMO-2");
  const sprint = await product("snapshot");
  assert.doesNotMatch(sprint, /Audit export validation|two weeks to validate the export/);
  const ticketData = await fixture.call({}, { id: "23" }, "engineer");
  assert.deepEqual(ticketData.items, []);
  assert.doesNotMatch(JSON.stringify(ticketData), /Audit export validation|two weeks/);
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", title);
  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  await product("wait", "--text", "Confirm new issue link");
  const modalContext = JSON.parse(await product("eval", "window.__createdIssueContext"));
  assert.equal(modalContext.data.context.projectId, "12");
  await assertCreatedIssue(product, "23", "DEMO-2");
  assert.ok(modalContext.data.context.summary.includes(title));
  assert.doesNotMatch(JSON.stringify(modalContext), /private-validation-details|two weeks to validate/i);

  await engineer("open", origin + "/?engineer");
  await engineer("wait", "--text", "Refresh");
  assert.doesNotMatch(await engineer("snapshot"), /Audit export validation|two weeks/);
  await inspectEngineerActions(engineer, "Issue before confirmation");

  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "--text", "Project context");
  await product("wait", "--load", "networkidle");
  const project = await product("snapshot");
  assert.doesNotMatch(project, /Confirm new issue link/);
  const commitment = project.split(/- article\b/).find((entry) => entry.includes(title));
  assert.ok(commitment);
  assert.match(commitment, /(?:button|link) "[^"]*\bDEMO-2\b/);
  await engineer("open", origin + "/?engineer&workspace");
  await engineer("wait", "--text", why);
  await engineer("find", "role", "button", "click", "--name", "Entire project");
  await engineer("wait", "--load", "networkidle");
  const allWork = await engineer("snapshot");
  assert.match(allWork, /Audit export validation/);
  await inspectEngineerActions(engineer, "Entire project");
  await engineer("find", "role", "button", "click", "--name", "Active sprints");
  await engineer("wait", "--text", issueKey);
  const workspace = await engineer("snapshot");
  assert.match(workspace, /Audit export validation/);
  const sprintTask = await engineer("find", "role", "article", "text", "--name", issueKey, "--exact");
  assert.ok(sprintTask.includes(why));
  const sprintActions = await inspectEngineerActions(engineer, "Active sprints");
  const issueControl = /\bDEMO-2\b/;
  const sprintIssue = sprintActions.find(action => action.article === issueKey && issueControl.test(action.name));
  assert.equal(sprintIssue?.destination, jiraDestination, "Expected the sprint issue control to open DEMO-2");
  await engineer("open", origin + "/?engineer&issue=" + issueKey);
  await engineer("wait", "--text", why);
  await engineer("reload");
  await engineer("wait", "--text", why);
  const direct = await engineer("find", "role", "article", "text", "--name", title, "--exact");
  assert.ok(direct.includes(why));
  await assertCommitmentMetadata(engineer, title, why, deadline);
  const ticketActions = (await inspectEngineerActions(engineer, "Issue after reload"))
    .filter(action => action.article === title);
  const ticketIssue = ticketActions.find(action => issueControl.test(action.name));
  assert.equal(ticketIssue?.destination, jiraDestination, "Expected the card's DEMO-2 control to open Jira");
  assert.ok(ticketActions.some(action => !issueControl.test(action.name) && action.destination === source),
    "Expected a separate card action to open the saved source");
  const handoff = await fixture.call({}, { id: issueKey }, "engineer");
  assert.equal(handoff.items.find((item) => item.title === title)?.url, source);
  const commitmentId = fixture.state.items.find((item) => item.title === title)?.id;
  assert.ok(commitmentId);
  const beforeAttempt = structuredClone(fixture.state);
  const forged = await fixture.call({ action: "linkCreated", id: commitmentId, issueIds: ["24"], revision: beforeAttempt.revision }, undefined, "engineer");
  assert.ok(forged.error);
  assert.deepEqual(fixture.state, beforeAttempt);
});

test("Product cancellation leaves an unlinked commitment intact", { timeout: 90000 }, async (t) => {
  const fixture = createForgeFixture();
  const title = "Cancel-safe commitment";
  const why = "Keep the validation window visible.";
  assert.equal((await fixture.call({ action: "save", revision: 0, item: {
    type: "Commitment", title, why, status: "Confirmed", keys: "", workScope: "unlinked",
  } })).saved, true);
  const { session, origin } = await openApp(t, fixture);
  const product = session("product");
  await product("open", origin);
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", title);
  const saved = structuredClone(fixture.state);
  assert.equal(saved.items[0].workScope, "unlinked");
  assert.deepEqual(saved.items[0].keys, []);

  await product("eval", "sessionStorage.setItem('cancelNextIssue', 'yes')");
  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  await product("wait", "--text", "Cancel-safe commitment");
  assert.doesNotMatch(await product("snapshot"), /Confirm new issue link/);
  assert.deepEqual(await jiraResults(product), [[]]);
  assert.deepEqual(fixture.state, saved);

  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  await product("wait", "--text", "Confirm new issue link");
  assert.deepEqual(await jiraResults(product), [[], ["23"]]);
  await assertCreatedIssue(product, "23", "DEMO-2");
  await product("find", "role", "button", "click", "--name", "Cancel");
  await product("wait", "--text", "Project context");
  assert.doesNotMatch(await product("snapshot"), /Confirm new issue link/);
  assert.deepEqual(fixture.state, saved);
  await product("reload");
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  const reloaded = await product("snapshot");
  assert.match(reloaded, /Cancel-safe commitment/);
  assert.match(reloaded, /Keep the validation window visible\./);
  assert.match(reloaded, /No work linked yet/);
  assert.deepEqual(await jiraResults(product), [[], ["23"]]);
  assert.deepEqual((await fixture.call({}, { id: "23" }, "engineer")).items, []);
  assert.deepEqual(fixture.state, saved);
});
