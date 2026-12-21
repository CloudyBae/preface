const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp }: import("./support.cts").Tools = require("./support.cts");

function checkObjectiveState(snapshot: string) {
  const state = snapshot.split("\n").find(line => /\bobjective\b/i.test(line) && /\bproject\b/i.test(line) &&
    /unavailable|(?:cannot|can['’]t|unable to) (?:show|display|access|load|read)|(?:not|isn['’]t) (?:visible|available|shown)|\bno [^.]*objective (?:is )?(?:visible|available|shown)/i.test(line));
  assert.ok(state, snapshot);
  assert.doesNotMatch(state, /not been confirmed|yet/i);
}

test("Entire project leads with its confirmed objective and keeps customer commitments discoverable", async (t) => {
  const year = new Date().getFullYear();
  const future = { key: "DEMO-5", fields: { project: { id: "12" }, summary: "Juniper onboarding", status: { name: "Open" } } };
  const fixture = createForgeFixture({ requestJira(path, options, fallback) {
    if (path.includes("/issue/DEMO-5?")) return { ok: true, json: () => future };
    if (path.includes("/search/jql") && !JSON.parse(options.body).jql.includes("openSprints")) {
      return { ok: true, json: () => ({ issues: [{ key: "DEMO-1" }, { key: "DEMO-2" }, future] }) };
    }
    return fallback(path, options);
  } });
  assert.equal((await fixture.call({ action: "save", revision: 0, item: {
    type: "Objective", title: "Reduce manual reconciliation", why: "Automate catalog matching because teams reconcile manually.", keys: "", workScope: "project", status: "Confirmed", page: "55",
  }})).saved, true);
  assert.equal((await fixture.call({ action: "save", revision: 1, item: {
    type: "Objective", title: "Linked objective", why: "Applies to the validation issue.", keys: "DEMO-1", workScope: "linked", status: "Confirmed",
  }})).saved, true);
  assert.equal((await fixture.call({ action: "save", revision: 2, item: {
    type: "Commitment", title: "Northstar validation", why: "The customer needs a week to validate imports.", keys: "DEMO-1", workScope: "linked", status: "Confirmed", date: (year - 1) + "-01-08", url: "https://northstar.example/launch",
  }})).saved, true);
  assert.equal((await fixture.call({ action: "save", revision: 3, item: {
    type: "Commitment", title: "Juniper onboarding", why: "The later launch begins automated imports.", keys: "DEMO-5", workScope: "linked", status: "Target", date: (year + 1) + "-01-15", url: "https://juniper.example/plan",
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
  assert.doesNotMatch(await viewer("snapshot"), /Juniper onboarding|DEMO-5/);
  await viewer("find", "role", "button", "click", "--name", "Entire project", "--exact");
  await viewer("wait", "--text", "Northstar validation");
  await viewer("wait", "--text", "Automate catalog matching because teams reconcile manually.");
  fixture.sourceFailure = "server";
  await viewer("find", "role", "button", "click", "--name", "Refresh");
  await viewer("wait", "--load", "networkidle");
  const unavailable = await viewer("snapshot");
  checkObjectiveState(unavailable);
  assert.match(unavailable, /Northstar validation/);
  assert.doesNotMatch(unavailable, /Reduce manual reconciliation|Automate catalog matching|Example · v11/);
  fixture.sourceFailure = "none";
  await viewer("find", "role", "button", "click", "--name", "Refresh");
  await viewer("wait", "--text", "Automate catalog matching because teams reconcile manually.");
  const view = await viewer("snapshot");
  const articleText = (title: string) =>
    viewer("find", "role", "article", "text", "--name", title, "--exact");
  const projectObjective = await viewer("find", "first", "article", "text");
  assert.match(projectObjective, /Reduce manual reconciliation/);
  assert.match(projectObjective, /Example · v11/);
  assert.match(view, /Linked objective/);
  const northstar = await articleText("Northstar validation");
  const juniper = await articleText("Juniper onboarding");
  const unscheduled = await articleText("Unscheduled follow-up");
  const decision = await articleText("Preserve manual review");
  assert.ok(northstar.includes("Jan 8, " + (year - 1)), northstar);
  assert.match(northstar, /past date/i);
  assert.match(northstar, /Confirmed/);
  assert.doesNotMatch(northstar, /completed|delivered/i);
  assert.match(northstar, /The customer needs a week to validate imports\./);
  assert.match(northstar, /northstar\.example/);
  assert.match(northstar, /DEMO-1/);
  assert.ok(juniper.includes("Jan 15, " + (year + 1)), juniper);
  assert.doesNotMatch(juniper, /past date|overdue|elapsed|expired|in the past|late\b/i);
  assert.match(juniper, /Target/);
  assert.doesNotMatch(juniper, /Confirmed/);
  assert.match(juniper, /The later launch begins automated imports\./);
  assert.match(juniper, /juniper\.example/);
  assert.match(juniper, /DEMO-5/);
  async function follow(title: string, key: string, source: string) {
    const tree = await viewer("snapshot");
    const lines = tree.split("\n");
    const article = lines.findIndex(line => line.includes('article "' + title + '"'));
    assert.ok(article >= 0, tree);
    const indent = lines[article].search(/\S/);
    const children = lines.slice(article + 1);
    const end = children.findIndex(line => line.search(/\S/) <= indent);
    const controls = end < 0 ? children : children.slice(0, end);
    const actions = controls.filter(line => /- (?:link|button) ".+"/.test(line));
    async function checkDestination(isTicket: boolean, target: string) {
      const ref = actions.find(line => line.includes(key) === isTicket)?.match(/ref=(e\d+)/)?.[1];
      assert.ok(ref, actions.join("\n"));
      await viewer("click", "@" + ref);
      assert.equal((await viewer("get", "text", "#bridge-destination")).trim(), target);
    }
    await checkDestination(true, "/browse/" + key);
    await checkDestination(false, source);
  }
  await follow("Northstar validation", "DEMO-1", "https://northstar.example/launch");
  await follow("Juniper onboarding", "DEMO-5", "https://juniper.example/plan");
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
  await viewer("wait", "--text", "Unconfirmed project direction");
  const view = await viewer("snapshot");
  checkObjectiveState(view);
  assert.match(view, /Unconfirmed project direction/);
  assert.match(view, /Ticket objective/);
  assert.doesNotMatch(view, /Add context|Create Jira issue|Edit/);
});
