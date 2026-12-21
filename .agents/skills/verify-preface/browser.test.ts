const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../../../tests/support/forge.cts").Tools = require("../../../tests/support/forge.cts");
const { openApp }: import("../../../tests/e2e/support.cts").Tools = require("../../../tests/e2e/support.cts");

async function workspace(t: import("node:test").TestContext, fixture = createForgeFixture()) {
  const { origin, session } = await openApp(t, fixture);
  const product = session("product");
  const engineer = session("engineer");
  const click = (name: string) => product("find", "role", "button", "click", "--name", name, "--exact");
  const fill = (label: string, value: string) => product("find", "label", label, "fill", value);
  const wait = (value: string) => product("wait", "--text", value);
  async function entireProject() {
    await wait("Entire project");
    await click("Entire project");
  }
  async function reloadProject() {
    await product("reload");
    await entireProject();
  }
  async function checkField(label: string, expected: string) {
    await product("find", "label", label, "click");
    assert.equal((await product("get", "value", ":focus")).trim(), expected, label);
  }
  async function editSaved(type: string, title: string, reason: string, url?: string) {
    await click("Edit");
    await checkField("Type", type);
    await checkField("Title", title);
    await checkField("Why it matters", reason);
    if (url) await checkField("Or external HTTPS link", url);
  }
  async function removeEntry() {
    await product("find", "role", "button", "click", "--name", "Remove");
    await click("Confirm removal");
    await wait("Add context");
    await reloadProject();
    await wait("Add an objective");
    assert.deepEqual((await fixture.call()).items, []);
  }
  await product("open", origin);
  await entireProject();
  return { fixture, origin, engineer, product, click, fill, wait, reloadProject, editSaved, removeEntry };
}

function jiraOnly(t: import("node:test").TestContext) {
  const fixture = createForgeFixture();
  fixture.version = null;
  return workspace(t, fixture);
}

test("Product manages an unlinked objective in Jira alone while sprint and ticket views exclude it", async (t) => {
  const { origin, engineer, product, click, fill, wait, reloadProject, editSaved, removeEntry } = await jiraOnly(t);
  await product("find", "role", "button", "click", "--name", "Add context");
  await fill("Title", "Future export milestone");
  await fill("Why it matters", "Schedule customer validation.");
  await click("Save context");
  await wait("Future export milestone");
  assert.match(await product("snapshot"), /Objective/);
  await click("Active sprints");
  await wait("Sprint work");
  assert.doesNotMatch(await product("snapshot"), /Future export milestone/);
  await click("Entire project");
  await editSaved("Objective", "Future export milestone", "Schedule customer validation.");
  await fill("Why it matters", "Reserve a customer validation window.");
  await click("Save context");
  await wait("Reserve a customer validation window.");
  await reloadProject();
  await wait("Reserve a customer validation window.");
  assert.match(await product("snapshot"), /Future export milestone/);
  await click("Create Jira issue");
  await wait("Confirm new issue link");
  await click("Cancel");
  await engineer("open", origin + "/?engineer");
  await engineer("wait", "--text", "Refresh");
  assert.doesNotMatch(await engineer("snapshot"), /Future export milestone|Reserve a customer validation window/);
  await editSaved("Objective", "Future export milestone", "Reserve a customer validation window.");
  await removeEntry();
  assert.doesNotMatch(await product("snapshot"), /Future export milestone|Reserve a customer validation window/);
});

test("Product replaces and removes an HTTPS reference in Jira alone", async (t) => {
  const { product, click, fill, wait, reloadProject, editSaved, removeEntry } = await jiraOnly(t);
  await product("find", "role", "button", "click", "--name", "Add context");
  await product("find", "label", "Type", "click");
  await product("select", ":focus", "Reference");
  await fill("Title", "Partner validation guide");
  await fill("Why it matters", "Coordinate release approval.");
  const link = "Or external HTTPS link";
  const original = "https://plan.example.org/early";
  const revised = "https://release.example.org/handoff";
  await fill(link, original);
  await click("Save context");
  await wait("plan.example.org");
  await editSaved("Reference", "Partner validation guide", "Coordinate release approval.", original);
  await fill(link, revised);
  await click("Save context");
  await wait("release.example.org");
  await reloadProject();
  await wait("release.example.org");
  const updated = await product("snapshot");
  assert.match(updated, /Partner validation guide/);
  assert.match(updated, /Coordinate release approval/);
  assert.doesNotMatch(updated, /plan\.example\.org/);
  await editSaved("Reference", "Partner validation guide", "Coordinate release approval.", revised);
  await removeEntry();
  assert.doesNotMatch(await product("snapshot"), /Partner validation guide|release\.example\.org/);
});

test("Product reviews a changed source and the engineer sees the acknowledged version after reload", async (t) => {
  const { fixture, origin, engineer, product, click, wait } = await workspace(t);
  const why = "The partner requires validated identifiers.";
  assert.equal((await fixture.call({ action: "save", revision: 0, item: {
    type: "Requirement", title: "Validate identifiers", why, keys: "DEMO-1", page: "55", status: "Confirmed",
  }})).saved, true);
  await engineer("set", "viewport", "360", "700");
  await engineer("open", origin + "/?engineer");
  await engineer("wait", "--text", why);
  await engineer("wait", "--text", "v11");
  fixture.version = 12;
  const deadline = Date.now() + 10_000;
  async function tabToRefresh(): Promise<void> {
    await engineer("press", "Tab");
    if ((await engineer("get", "count", ":focus")).trim() !== "0" && (await engineer("get", "text", ":focus")).trim() === "Refresh") return;
    if (Date.now() >= deadline) throw new Error("Refresh was unreachable from the keyboard");
    await tabToRefresh();
  }
  await tabToRefresh();
  await engineer("press", "Enter");
  await engineer("wait", "--text", "v12");
  const panel = await engineer("snapshot");
  assert.match(panel, /From DEMO-1/);
  assert.match(panel, /Source updated/);
  assert.doesNotMatch(panel, /Create Jira issue|Mark v12 reviewed/);
  await click("Refresh");
  await wait("Source updated");
  await click("Review");
  await wait("Reviewed v11");
  await click("Back");
  await product("reload");
  await wait("Source updated");
  await click("Review");
  await click("Mark v12 reviewed");
  await wait("Entire project");
  await engineer("reload");
  await engineer("wait", "--text", why);
  const updated = await engineer("snapshot");
  assert.match(updated, /v12/);
  assert.doesNotMatch(updated, /Source updated/);
});

test("engineer sees partial source status and independent rationale without protected page details", async (t) => {
  const { fixture, origin, engineer } = await workspace(t);
  await fixture.call({ action: "save", revision: 0, item: {
    type: "Commitment", title: "Release API", why: "Keep validation on schedule.", keys: "DEMO-2", page: "", status: "Confirmed",
  }});
  await fixture.call({ action: "save", revision: 1, item: {
    type: "Requirement", title: "Page backed", why: "Protected page rationale.", keys: "", page: "55", status: "Confirmed",
  }});
  await engineer("open", origin + "/?engineer");
  await engineer("wait", "--text", "Protected page rationale.");
  assert.match(await engineer("snapshot"), /Example · v11/);
  fixture.sourceFailure = "throw";
  await engineer("find", "role", "button", "click", "--name", "Refresh", "--exact");
  await engineer("wait", "--text", "Some source pages could not be checked");
  const panel = await engineer("snapshot");
  assert.match(panel, /Keep validation on schedule\./);
  assert.match(panel, /(?:button|link) "[^"]*\bDEMO-2\b/);
  const unavailable = panel.split(/- article\b/).find(entry => entry.includes("Source unavailable"));
  assert.ok(unavailable);
  assert.doesNotMatch(unavailable, /- (?:button|link)\b/);
  assert.doesNotMatch(panel, /Protected page rationale|Page backed|Example|v11/);
});

test("a future page outage does not distract from available sprint work", async (t) => {
  const fixture = createForgeFixture();
  const item = { type: "Commitment", title: "Launch window", why: "Give the client time to validate.", status: "Confirmed" };
  assert.equal((await fixture.call({ action: "save", revision: 0, item: { ...item, keys: "DEMO-1" } })).saved, true);
  assert.equal((await fixture.call({ action: "save", revision: 1, item: {
    ...item, title: "Next year", why: "Private plans", workScope: "unlinked", page: "55",
  } })).saved, true);
  fixture.sourceFailure = "server";
  const { origin, session } = await openApp(t, fixture);
  const product = session("product");
  await product("open", origin);
  await product("wait", "--text", "Sprint work");
  const view = await product("snapshot");
  assert.match(view, /Give the client time to validate/);
  assert.doesNotMatch(view, /source pages could not be checked|Source unavailable|Next year|Private plans/i);
  await product("find", "role", "button", "click", "--name", "Entire project", "--exact");
  await product("wait", "--text", "Source unavailable");
  assert.doesNotMatch(await product("snapshot"), /Next year|Private plans/i);
});

test("Product cannot open a stale editor or review while Jira rechecks access", { timeout: 30_000 }, async (t) => {
  const gate = Promise.withResolvers<void>();
  let refreshing = false;
  const fixture = createForgeFixture({ requestJira(path, options, fallback) {
    if (refreshing && path.includes("/search/jql") && !JSON.parse(options.body).jql.includes("openSprints"))
      return { ok: true, json: async () => {
        await gate.promise;
        return { issues: [], isLast: false };
      } };
    return fallback(path, options);
  } });
  fixture.state = { revision: 1, items: [{
    id: "decision", title: "Audit retention", why: "Archive after a month.", type: "Decision",
    status: "Confirmed", keys: ["DEMO-1"], page: "55", reviewed: 10,
  }] };
  const { origin, session } = await openApp(t, fixture);
  const product = session("product");
  await product("open", origin);
  await product("wait", "--text", "Source updated");
  const available = await product("snapshot");
  assert.match(available, /button "Edit"(?! [^\n]*disabled)/);
  assert.match(available, /button "Review"(?! [^\n]*disabled)/);
  refreshing = true;
  try {
    await product("find", "role", "button", "click", "--name", "Refresh", "--exact");
    assert.doesNotMatch(await product("snapshot"), /button "(?:Edit|Review)"(?! [^\n]*disabled)/);
  } finally {
    gate.resolve();
  }
  await product("wait", "--text", "Some issue links could not be checked");
  assert.doesNotMatch(await product("snapshot"), /Audit retention|Archive after a month|DEMO-1\b/);
});

test("issue panel retries a failed Jira association lookup while keeping independent rationale", async (t) => {
  let failAssociations = false;
  const fixture = createForgeFixture({ requestJira: (path, options, fallback) => {
    if (failAssociations && path.includes("/search/jql")) return { ok: false, status: 503 };
    return fallback(path, options);
  } });
  fixture.state = { revision: 2, items: [
    { type: "Commitment", title: "Independent rationale", why: "Keep the launch plan intact.", keys: [], page: "", status: "Confirmed", id: "independent" },
    { type: "Commitment", title: "Linked rationale", why: "Ticket only rationale.", keys: ["DEMO-1"], page: "", status: "Confirmed", id: "linked" },
  ] };
  const { origin, session } = await openApp(t, fixture);
  const engineer = session("engineer");
  await engineer("open", origin + "/?engineer");
  await engineer("wait", "--text", "Ticket only rationale.");
  failAssociations = true;
  await engineer("find", "role", "button", "click", "--name", "Refresh", "--exact");
  await engineer("wait", "--text", "Some issue links could not be checked");
  let panel = await engineer("snapshot");
  assert.match(panel, /Keep the launch plan intact\./);
  assert.doesNotMatch(panel, /Ticket only rationale\.|Linked rationale|DEMO-1/);
  failAssociations = false;
  await engineer("find", "role", "button", "click", "--name", "Refresh", "--exact");
  await engineer("wait", "--text", "Ticket only rationale.");
  panel = await engineer("snapshot");
  assert.match(panel, /Keep the launch plan intact\./);
  assert.doesNotMatch(panel, /Some issue links could not be checked/);
});

test("sprint work reports uncertain linked rationale during a partial association lookup", async (t) => {
  const fixture = createForgeFixture({ requestJira: (path, options, fallback) => {
    if (path.includes("/search/jql") && !JSON.parse(options.body).jql.includes("openSprints")) return { ok: false, status: 503 };
    return fallback(path, options);
  } });
  fixture.state = { revision: 3, items: [
    { type: "Commitment", title: "Private sprint reason", why: "Only visible after link verification.", keys: ["DEMO-1"], page: "", status: "Confirmed", id: "linked" },
  ] };
  fixture.admin = false;
  const { origin, session } = await openApp(t, fixture);
  const engineer = session("engineer");
  await engineer("open", origin);
  await engineer("wait", "--text", "Sprint work");
  await engineer("find", "role", "button", "click", "--name", "Active sprints");
  await engineer("wait", "--text", "Linked rationale could not be verified");
  const panel = await engineer("snapshot");
  assert.match(panel, /DEMO-2/);
  assert.doesNotMatch(panel, /No linked rationale yet|Only visible after link verification\.|Private sprint reason/);
});

test("Entire project leads with its confirmed objective and keeps customer commitments discoverable", async (t) => {
  const fixture = createForgeFixture();
  assert.equal((await fixture.call({ action: "save", revision: 0, item: {
    type: "Objective", title: "Project objective", why: "Automate catalog matching because teams reconcile manually.", keys: "", workScope: "project", status: "Confirmed", page: "55",
  }})).saved, true);
  assert.equal((await fixture.call({ action: "save", revision: 1, item: {
    type: "Objective", title: "Linked objective", why: "Applies to the validation issue.", keys: "DEMO-1", workScope: "linked", status: "Confirmed",
  }})).saved, true);
  assert.equal((await fixture.call({ action: "save", revision: 2, item: {
    type: "Commitment", title: "Northstar validation", why: "The customer needs a week to validate imports.", keys: "DEMO-1", workScope: "linked", status: "Confirmed", date: "2020-01-08", url: "https://northstar.example/launch",
  }})).saved, true);
  assert.equal((await fixture.call({ action: "save", revision: 3, item: {
    type: "Commitment", title: "Juniper onboarding", why: "The later launch begins automated imports.", keys: "DEMO-2", workScope: "linked", status: "Target", date: "2027-01-15", url: "https://juniper.example/plan",
  }})).saved, true);
  assert.equal((await fixture.call({ action: "save", revision: 4, item: {
    type: "Decision", title: "Preserve manual review", why: "Keep exceptions reviewable during rollout.", keys: "", workScope: "project", status: "Confirmed", url: "https://northstar.example/decision",
  }})).saved, true);
  assert.equal((await fixture.call({ action: "save", revision: 5, item: {
    type: "Commitment", title: "Unscheduled follow-up", why: "Keep this work visible without a date.", keys: "", workScope: "project", status: "Proposed",
  }})).saved, true);
  fixture.admin = false;
  const { origin, session } = await openApp(t, fixture);
  const viewer = session("engineer");
  await viewer("open", origin);
  await viewer("wait", "--text", "Northstar validation");
  await viewer("find", "role", "button", "click", "--name", "Active sprints", "--exact");
  const sprintLead = await viewer("find", "first", "article", "text");
  assert.match(sprintLead, /Linked objective/);
  await viewer("find", "role", "button", "click", "--name", "Entire project", "--exact");
  await viewer("wait", "--text", "Northstar validation");
  const view = await viewer("snapshot");
  const articleText = (title: string) =>
    viewer("find", "role", "article", "text", "--name", title, "--exact");
  const projectObjective = await viewer("find", "first", "article", "text");
  assert.match(projectObjective, /Project objective/);
  assert.match(projectObjective, /Example · v11/);
  assert.match(view, /Linked objective/);
  const northstar = await articleText("Northstar validation");
  const juniper = await articleText("Juniper onboarding");
  const unscheduled = await articleText("Unscheduled follow-up");
  const decision = await articleText("Preserve manual review");
  assert.match(northstar, /Jan 8, 2020/);
  assert.match(northstar, /past date/i);
  assert.match(northstar, /Confirmed/);
  assert.doesNotMatch(northstar, /completed|delivered/i);
  assert.match(northstar, /The customer needs a week to validate imports\./);
  assert.match(northstar, /External reference · northstar\.example/);
  assert.match(northstar, /DEMO-1/);
  assert.match(juniper, /Jan 15, 2027/);
  assert.match(juniper, /Target/);
  assert.doesNotMatch(juniper, /Confirmed/);
  assert.match(juniper, /The later launch begins automated imports\./);
  assert.match(juniper, /External reference · juniper\.example/);
  assert.match(juniper, /DEMO-2/);
  assert.match(decision, /Keep exceptions reviewable during rollout\./);
  assert.match(decision, /northstar\.example/);
  assert.match(unscheduled, /Keep this work visible without a date\./);
  assert.ok(view.indexOf("Northstar validation") < view.indexOf("Juniper onboarding"));
  assert.ok(view.indexOf("Juniper onboarding") < view.indexOf("Unscheduled follow-up"));
  assert.doesNotMatch(view, /Add context|Create Jira issue|Edit/);
});

test("a linked confirmed objective does not replace a missing confirmed project objective", async (t) => {
  const fixture = createForgeFixture();
  assert.equal((await fixture.call({ action: "save", revision: 0, item: {
    type: "Objective", title: "Unconfirmed project direction", why: "Still under discussion.", keys: "", workScope: "project", status: "Proposed",
  }})).saved, true);
  assert.equal((await fixture.call({ action: "save", revision: 1, item: {
    type: "Objective", title: "Ticket objective", why: "Applies to one issue.", keys: "DEMO-1", workScope: "linked", status: "Confirmed",
  }})).saved, true);
  fixture.admin = false;
  const { origin, session } = await openApp(t, fixture);
  const viewer = session("engineer");
  await viewer("open", origin);
  await viewer("wait", "--text", "Project context");
  await viewer("find", "role", "button", "click", "--name", "Entire project", "--exact");
  await viewer("wait", "--text", "No confirmed project-wide objective yet.");
  const view = await viewer("snapshot");
  assert.match(view, /No confirmed project-wide objective yet\./);
  assert.match(view, /Unconfirmed project direction/);
  assert.match(view, /Ticket objective/);
  assert.doesNotMatch(view, /Add context|Create Jira issue|Edit/);
});
