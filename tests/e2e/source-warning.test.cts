const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp }: import("./support.cts").Tools = require("./support.cts");

type Browser = ReturnType<Awaited<ReturnType<typeof openApp>>["session"]>;

function createScenario(sprintKeys = ["DEMO-2", "DEMO-3"]) {
  const fixture = createForgeFixture({ sprintKeys });
  fixture.version = 10;
  fixture.state = { revision: 1, items: [
    { id: "epic-source", type: "Decision", title: "Partner sign-off", why: "Obtain customer sign-off before release.", status: "Confirmed", keys: ["DEMO-1", "DEMO-3"], workScope: "linked", reviewed: 10, page: "55" },
    { id: "project", type: "Objective", title: "Service resilience", why: "Reduce failed requests.", status: "Confirmed", keys: [], workScope: "project" },
  ] };
  return fixture;
}

async function openSurface(browser: Browser, origin: string, route: string, ready = "Partner sign-off") {
  await browser("open", origin + route);
  await browser("wait", "--text", ready);
  return browser("snapshot");
}

async function refresh(browser: Browser) {
  await browser("find", "role", "button", "click", "--name", "Refresh");
  return readWarning(browser);
}

const words = (value: string) => value.toLowerCase().match(/[\p{L}\p{N}]+/gu);

function regionActions(snapshot: string, label: string | RegExp) {
  const lines = snapshot.split("\n");
  const index = lines.findIndex(line => {
    const name = line.match(/- region "([^"]+)"/)?.[1];
    return name && (typeof label === "string" ? name === label : label.test(name));
  });
  assert.notEqual(index, -1, "Missing region " + String(label));
  const depth = lines[index].search(/\S/);
  const children = lines.slice(index + 1);
  const end = children.findIndex(line => line.search(/\S/) <= depth);
  return (end < 0 ? children : children.slice(0, end)).flatMap(line => {
    const match = line.match(/- (?:link|button) "([^"]+)".*?\bref=(e\d+)/);
    return match ? [{ name: match[1], ref: "@" + match[2] }] : [];
  });
}

function reviewAction(snapshot: string, title = "Partner sign-off") {
  const actions = regionActions(snapshot, title);
  const action = actions.length === 1 ? actions[0] : actions.find(item => /review|compare|inspect/i.test(item.name));
  assert.ok(action);
  return action;
}

async function readWarning(browser: Browser, title = "Partner sign-off") {
  await browser("wait", "--text", "v11");
  const snapshot = await browser("snapshot");
  const alert = await browser("find", "role", "region", "text", "--name", title, "--exact");
  const action = reviewAction(snapshot, title);
  const offset = alert.lastIndexOf(action.name);
  assert.notEqual(offset, -1);
  const message = alert.slice(0, offset) + alert.slice(offset + action.name.length);
  assert.deepEqual(words(message), words("Source updated Review needed " + title + " v10 v11"));
  return snapshot;
}

async function followReviewLink(browser: Browser, label: RegExp, destination: string) {
  const actions = await browser("snapshot", "-i");
  const link = actions.split("\n").find(line => /- (?:button|link) "/.test(line) && label.test(line));
  const ref = link?.match(/\bref=(e\d+)/);
  assert.ok(ref, "Missing a review action for " + destination);
  await browser("click", "@" + ref[1]);
  assert.equal((await browser("get", "text", "#bridge-destination")).trim(), destination);
}

function assertReviewed(text: string) {
  assert.match(text, /\bv10\b.*\bReviewed\b/i);
  assert.doesNotMatch(text, /Source updated/u);
}

function assertPending(text: string) {
  assert.match(text, /Obtain customer sign-off before release\./u);
}

test("a changed source stays visibly pending on project, sprint and issue views", { timeout: 90_000 }, async (t) => {
  const fixture = createScenario();
  const before = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const projectBrowser = session("project-warning");
  await openSurface(projectBrowser, origin, "/?engineer&workspace");
  await projectBrowser("find", "role", "button", "click", "--name", "Entire project");
  assertReviewed(await projectBrowser("snapshot"));

  const sprintBrowser = session("sprint-warning");
  assertReviewed(await openSurface(sprintBrowser, origin, "/?engineer&workspace"));
  const issueBrowser = session("issue-warning");
  assertReviewed(await openSurface(issueBrowser, origin, "/?engineer&issue=DEMO-2"));

  const direct = session("direct-warning");
  assertReviewed(await openSurface(direct, origin, "/?engineer&issue=DEMO-3"));
  fixture.version = 11;
  const project = await refresh(projectBrowser);
  assertPending(project);
  assert.match(project, /Service resilience[\s\S]+Source updated/);
  assertPending(await refresh(sprintBrowser));
  const inheritedIssue = await refresh(issueBrowser);
  assertPending(inheritedIssue);
  assert.match(inheritedIssue, /Source updated[\s\S]+Service resilience/);
  assertPending(await refresh(direct));

  await projectBrowser("click", reviewAction(await projectBrowser("snapshot")).ref);
  await projectBrowser("wait", "--text", "Reviewed v10");
  const review = await projectBrowser("snapshot");
  assert.match(review, /\breviewed\s+v10\b/i);
  assert.match(review, /\bcurrent\s+v11\b/i);
  const linkedKeys = (label: RegExp) => regionActions(review, label)
    .flatMap(action => action.name.match(/\bDEMO-\d+\b/g) ?? [])
    .toSorted((left, right) => left.localeCompare(right));
  assert.deepEqual(linkedKeys(/explicit/i), ["DEMO-1", "DEMO-3"]);
  assert.deepEqual(linkedKeys(/inherited/i), ["DEMO-2"]);
  assert.match(review, /compare|check the differences/i);
  assert.match(review, /may .*unchanged|might not .*change/i);
  assert.match(review, /(?:tickets|children|issues|work items).{0,35}inherit/i);
  await followReviewLink(projectBrowser, /\bDEMO-1\b/, "/browse/DEMO-1");
  await followReviewLink(projectBrowser, /\bDEMO-3\b/, "/browse/DEMO-3");
  await followReviewLink(projectBrowser, /\bDEMO-2\b/, "/browse/DEMO-2");
  await followReviewLink(projectBrowser, /Confluence/i, "/wiki/pages/viewpage.action?pageId=55");
  await projectBrowser("find", "role", "button", "click", "--name", "Back", "--exact");
  const returned = await projectBrowser("snapshot");
  assert.match(returned, /Service resilience[\s\S]+region "Partner sign-off"/);
  assert.doesNotMatch(returned, /heading "Sprint work"/);
  assertPending(await readWarning(projectBrowser));
  await projectBrowser("reload");
  assertPending(await readWarning(projectBrowser));
  assert.deepEqual(fixture.state, before);

  const unrelated = await openSurface(session("unrelated-issue"), origin, "/?engineer&issue=DEMO-5", "Service resilience");
  assert.doesNotMatch(unrelated, /Partner sign-off|Review needed/u);
});

test("source warnings for work outside the sprint stay in Entire project", async t => {
  const fixture = createScenario();
  fixture.state.items.push({ ...fixture.state.items[0], id: "later", title: "Next quarter audit", keys: ["DEMO-5"] });
  const { origin, session } = await openApp(t, fixture);
  const browser = session("future-warning");
  await openSurface(browser, origin, "/?workspace");
  fixture.version = 11;
  const sprint = await refresh(browser);
  assert.doesNotMatch(sprint, /Next quarter audit/);
  await browser("find", "role", "button", "click", "--name", "Entire project");
  await readWarning(browser, "Next quarter audit");
});

test("review explains possible child impact even without sprint examples", async t => {
  const fixture = createScenario([]);
  fixture.version = 11;
  const { origin, session } = await openApp(t, fixture);
  const browser = session("no-sprint-review");
  await openSurface(browser, origin, "/?engineer&workspace");
  await browser("click", reviewAction(await browser("snapshot")).ref);
  await browser("wait", "--text", "Reviewed v10");
  const review = await browser("snapshot");
  assert.match(review, /(?:tickets|children|issues|work items).{0,35}inherit/i);
  assert.doesNotMatch(review, /DEMO-2/);
});

test("a readable page without a saved baseline makes no review claim", async t => {
  const fixture = createScenario();
  delete fixture.state.items[0].reviewed;
  const before = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const result = await openSurface(session("no-baseline"), origin, "/?engineer&issue=DEMO-2");
  assert.match(result, /v10.*unverified/i);
  assert.doesNotMatch(result, /source updated|review needed|\breviewed\b|vundefined/i);
  assert.deepEqual(fixture.state, before);
});
