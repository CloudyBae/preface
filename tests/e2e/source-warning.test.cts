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

const words = (value: string) => value.toLowerCase().match(/[\p{L}\p{N}]+/gu);

async function readWarning(browser: Browser) {
  await browser("wait", "--text", "v11");
  const alert = await browser("find", "role", "region", "text", "--name", "Partner sign-off", "--exact");
  assert.deepEqual(words(alert), words("Source updated Review needed Partner sign-off v10 v11 Review"));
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

  await projectBrowser("find", "role", "button", "click", "--name", "Review");
  await projectBrowser("wait", "--text", "Reviewed v10");
  const review = await projectBrowser("snapshot");
  const groups = review.split(/\n(?=\s*- heading )/u);
  const linkedKeys = (label: RegExp) => {
    const group = groups.find(block => label.test(block.split("\n")[0]));
    assert.ok(group);
    return Array.from(group.matchAll(/- (?:button|link) "[^"]*\b(DEMO-\d+)\b[^"]*"/g), match => match[1]).toSorted((left, right) => left.localeCompare(right));
  };
  assert.deepEqual(linkedKeys(/explicit/i), ["DEMO-1", "DEMO-3"]);
  assert.deepEqual(linkedKeys(/inherited/i), ["DEMO-2"]);
  assert.match(review, /compare|check the differences/i);
  assert.match(review, /may .*unchanged|might not .*change/i);
  assert.match(review, /other tickets|example|additional|only.*view/i);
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
  const warning = await browser("find", "role", "region", "text", "--name", "Next quarter audit", "--exact");
  assert.match(warning, /Review needed.*v10.*v11/is);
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
