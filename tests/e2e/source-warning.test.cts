const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp }: import("./support.cts").Tools = require("./support.cts");

type Browser = ReturnType<Awaited<ReturnType<typeof openApp>>["session"]>;

function createScenario() {
  const fixture = createForgeFixture({ sprintKeys: ["DEMO-2", "DEMO-3"] });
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

async function readWarning(browser: Browser) {
  await browser("wait", "--text", "v11");
  const alert = await browser("find", "role", "region", "text", "--name", "Partner sign-off", "--exact");
  assert.match(alert, /Source updated.*Review needed/i);
  assert.match(alert, /\bv10\b.*\bv11\b/);
  return browser("snapshot");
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
  assert.doesNotMatch(text, /requirement (?:has )?changed|must (?:change|update) Jira/i);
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

  fixture.version = 11;
  assertPending(await refresh(projectBrowser));
  assertPending(await refresh(sprintBrowser));
  assertPending(await refresh(issueBrowser));

  await projectBrowser("find", "role", "button", "click", "--name", "Review");
  await projectBrowser("wait", "--text", "Reviewed v10");
  const review = await projectBrowser("snapshot");
  const [explicit, inherited] = review.split(/inherited/i);
  assert.match(explicit, /explicit[\s\S]*DEMO-1/i);
  assert.match(explicit, /DEMO-3\b/);
  assert.doesNotMatch(explicit, /DEMO-2\b/);
  assert.match(inherited, /DEMO-2/);
  assert.doesNotMatch(inherited, /DEMO-[13]\b/);
  assert.match(review, /other tickets|example|additional|only.*view/i);
  await followReviewLink(projectBrowser, /\bDEMO-1\b/, "/browse/DEMO-1");
  await followReviewLink(projectBrowser, /\bDEMO-3\b/, "/browse/DEMO-3");
  await followReviewLink(projectBrowser, /\bDEMO-2\b/, "/browse/DEMO-2");
  await followReviewLink(projectBrowser, /Confluence/i, "/wiki/pages/viewpage.action?pageId=55");
  await projectBrowser("find", "role", "button", "click", "--name", "Back", "--exact");
  await projectBrowser("reload");
  assertPending(await readWarning(projectBrowser));
  assert.deepEqual(fixture.state, before);

  const unrelated = await openSurface(session("unrelated-issue"), origin, "/?engineer&issue=DEMO-5", "Service resilience");
  assert.doesNotMatch(unrelated, /Partner sign-off|Review needed/u);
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
