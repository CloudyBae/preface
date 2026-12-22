const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { waitForSnapshot, assertReviewComparison, waitForReview, warningAction, openApp, inspectEngineerActions, jiraResults }: import("./support.cts").Tools = require("./support.cts");

type Browser = ReturnType<Awaited<ReturnType<typeof openApp>>["session"]>;

const protectedDetails = /Private page record|Preserve the agreed release scope|source-only-secret|Example|(?<![\p{L}\d])55(?!\d)|(?<!\d)(?:741|953)(?!\d)/iu;

function scenario() {
  const fixture = createForgeFixture();
  fixture.version = 953;
  fixture.state = { revision: 1, items: [
    { id: "decision", type: "Decision", title: "Private page record", why: "Preserve the agreed release scope. Internal marker: source-only-secret.", status: "Confirmed", keys: ["DEMO-1"], page: "55", reviewed: 741 },
  ] };
  return fixture;
}

async function openReview(browser: Browser, origin: string, route: string, workspace: boolean) {
  await browser("open", origin + route);
  await browser("wait", "--text", "Private page record");
  const placement = await browser("snapshot");
  if (workspace) {
    assert.match(placement, /Project context/u);
    await browser("find", "role", "button", "click", "--name", "Entire project");
  } else {
    assert.match(placement, /Direct/u);
    assert.doesNotMatch(placement, /Entire project|Active sprints|Add context/u);
  }
  await inspectWarning(browser);
}

async function inspectWarning(browser: Browser) {
  const action = warningAction(await browser("snapshot"), "Private page record");
  assert.ok(action);
  await browser("click", action.ref);
  const review = await waitForReview(browser, "Private page record");
  assertReviewComparison(review, 741, 953);
  return review;
}

async function startFollowUp(browser: Browser) {
  const screen = await browser("snapshot");
  const control = [...screen.matchAll(/- (?:button|link|menuitem) "([^"]+)"[^\n]*?\bref=(e\d+)/gu)]
    .find(([, name]) => /\b(?:jira|issue|task|work item)\b/iu.test(name) && /\b(?:create|new (?:jira )?(?:issue|task|work item)|follow[ -]?up)\b/iu.test(name));
  assert.ok(control, "Product needs an accessible control to create Jira work");
  await browser("click", "@" + control[2]);
}

async function productFlow(t: import("node:test").TestContext, route: string, workspace: boolean) {
  const fixture = scenario();
  const initial = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const product = session("review-product-" + (workspace ? "workspace" : "issue"));
  await openReview(product, origin, route, workspace);
  await product("eval", `{
    window.associationEvents = [];
    window.addEventListener("click", event => {
      if (event.isTrusted && event.target.closest("button")?.textContent.trim() === "Confirm link") window.associationEvents.push("confirmed");
    }, true);
    const send = window.fetch;
    window.fetch = (url, options) => {
      if (options?.body && JSON.parse(options.body).action === "linkCreated") window.associationEvents.push("sent");
      return send(url, options);
    };
  }`);
  await startFollowUp(product);
  const modal = JSON.parse(await product("eval", "window.__createdIssueContext"));
  assert.equal(modal.data.context.projectId, "12");
  assert.equal(typeof modal.data.context.summary, "string");
  assert.match(modal.data.context.summary, /\b(?:follow[ -]?up|review|compare|verify|check|confirm|revisit|clarify|investigate|resolve|reconcile|evaluate)\b/iu);
  assert.match(modal.data.context.summary, /\b(?:source|context|preface|decision|requirement|change|update|confluence|revision|version|evidence|page)\b/iu);
  assert.doesNotMatch(JSON.stringify(modal), protectedDetails);
  assert.doesNotMatch(JSON.stringify(modal), /DEMO-1/iu);
  assert.deepEqual(await jiraResults(product), [["23"]]);
  await product("wait", "--text", "Confirm new issue link");
  assert.deepEqual(JSON.parse(await product("eval", "window.associationEvents")), []);
  assert.deepEqual(fixture.state, initial);
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "--text", "DEMO-2");
  assert.deepEqual(JSON.parse(await product("eval", "window.associationEvents")), ["confirmed", "sent"]);
  assert.match(await product("snapshot"), /Review needed/iu);
  const linked = fixture.state.items.find(item => item.id === "decision");
  assert.deepEqual(linked?.keys.toSorted(), [...initial.items[0].keys, "DEMO-2"].toSorted());
  assert.equal(linked?.reviewed, initial.items[0].reviewed);
  const reopened = await inspectWarning(product);
  assert.match(reopened, /DEMO-2\b/u);
  assert.equal(fixture.state.items.find(item => item.id === "decision")?.reviewed, initial.items[0].reviewed);
}

test("Product can create and link a review follow-up from workspace and issue reviews", { timeout: 120_000 }, async t => {
  await productFlow(t, "/", true);
  await productFlow(t, "/?issue=DEMO-1", false);
});

async function engineerFlow(t: import("node:test").TestContext, route: string, workspace: boolean) {
  const fixture = scenario();
  const { origin, session } = await openApp(t, fixture);
  const engineer = session("review-engineer-" + (workspace ? "workspace" : "issue"));
  await openReview(engineer, origin, route, workspace);
  assert.doesNotMatch(await engineer("snapshot"), /(?:button|link|menuitem) "(?:[^"]*\bcreate\b[^"]*)"/iu);
  const actions = await inspectEngineerActions(engineer, workspace ? "Project review" : "Issue review", true);
  const paths = actions.flatMap(({ destination }) => {
    if (!destination) return [];
    const url = new URL(destination, origin);
    return [url.pathname + url.search];
  });
  const expected = new Set(["/browse/DEMO-1", "/wiki/pages/viewpage.action?pageId=55"]);
  if (workspace) expected.add("/browse/DEMO-2");
  assert.deepEqual(new Set(paths), expected);
}

test("engineers have no Preface create path from workspace or issue reviews", { timeout: 120_000 }, async t => {
  await engineerFlow(t, "/?workspace", true);
  await engineerFlow(t, "/?engineer&issue=DEMO-1", false);
});

test("canceling native creation leaves the source review pending", { timeout: 90_000 }, async t => {
  const fixture = scenario();
  const baseline = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const product = session("review-cancel");
  await openReview(product, origin, "/?issue=DEMO-1", false);
  await product("eval", "sessionStorage.setItem('cancelNextIssue', 'yes')");
  await startFollowUp(product);
  const review = await waitForReview(product, "Private page record");
  assertReviewComparison(review, 741, 953);
  assert.deepEqual(await jiraResults(product), [[]]);
  assert.deepEqual(fixture.state, baseline);
});

async function refusedFollowUp(t: import("node:test").TestContext, workspace: boolean) {
  const fixture = scenario();
  const baseline = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const product = session("review-cancel-" + (workspace ? "workspace" : "issue"));
  await openReview(product, origin, workspace ? "/" : "/?issue=DEMO-1", workspace);
  await startFollowUp(product);
  await product("wait", "--text", "Confirm new issue link");
  fixture.version = null;
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "[role=alert]");
  assert.doesNotMatch(await product("snapshot"), protectedDetails);
  await product("find", "role", "button", "click", "--name", "Cancel");
  const fresh = await waitForSnapshot(product, page => /button "Refresh"(?![^\n]*disabled)/u.test(page),
    "Cancel returns to the project or ticket after checking the source");
  assert.doesNotMatch(fresh + await product("get", "text", "body"), protectedDetails);
  assert.match(fresh, /unavailable|could not be checked/iu);
  const controls = await inspectEngineerActions(product, "After refused link", false, [["23"]]);
  for (const { destination } of controls) assert.doesNotMatch(decodeURIComponent(destination), protectedDetails);
  assert.deepEqual(await jiraResults(product), [["23"]]);
  assert.deepEqual(fixture.state, baseline);
}

test("canceling after source access is refused discards stale review data", { timeout: 90_000 }, async t => {
  await refusedFollowUp(t, true);
  await refusedFollowUp(t, false);
});
