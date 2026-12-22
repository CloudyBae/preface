const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp }: import("./support.cts").Tools = require("./support.cts");

type Browser = ReturnType<Awaited<ReturnType<typeof openApp>>["session"]>;

function scenario() {
  const fixture = createForgeFixture();
  fixture.version = 11;
  fixture.state = { revision: 1, items: [
    { id: "decision", type: "Decision", title: "Private page record", why: "Preserve the agreed release scope. Internal marker: source-only-secret.", status: "Confirmed", keys: ["DEMO-1"], page: "55", reviewed: 10 },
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
  await browser("find", "role", "button", "click", "--name", "Review");
  await browser("wait", "--text", "Open Confluence");
  assert.match(await browser("snapshot"), /v10.*v11/u);
}

async function productFlow(t: import("node:test").TestContext, route: string, workspace: boolean) {
  const fixture = scenario();
  const initial = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const product = session("review-product-" + (workspace ? "workspace" : "issue"));
  const jiraResults = async () => JSON.parse(await product("eval", "JSON.parse(sessionStorage.getItem('jiraResults'))"));
  await openReview(product, origin, route, workspace);
  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  const modal = JSON.parse(await product("eval", "window.__createdIssueContext"));
  assert.equal(modal.data.context.projectId, "12");
  assert.equal(typeof modal.data.context.summary, "string");
  assert.match(modal.data.context.summary, /decision/iu);
  assert.doesNotMatch(JSON.stringify(modal), /Private page record|Preserve the agreed release scope|source-only-secret|DEMO-1|\b55\b/iu);
  assert.deepEqual(await jiraResults(), [["23"]]);
  await product("wait", "--text", "Confirm new issue link");
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "--load", "networkidle");
  assert.match(await product("snapshot"), /Review needed/iu);
  const linked = fixture.state.items.find(item => item.id === "decision");
  assert.deepEqual(linked?.keys.toSorted(), [...initial.items[0].keys, "DEMO-2"].toSorted());
  assert.equal(linked?.reviewed, initial.items[0].reviewed);
  assert.equal(fixture.state.revision, initial.revision + 1);
  await product("find", "role", "button", "click", "--name", "Review");
  await product("wait", "--text", "Open Confluence");
  const reopened = await product("snapshot");
  assert.match(reopened, /v10.*v11/u);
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
  assert.doesNotMatch(await engineer("snapshot"), /(?:link|button) "[^"]*(?:create|follow[- ]?up|new (?:issue|work))/iu);
}

test("engineers have no Preface create path from workspace or issue reviews", { timeout: 120_000 }, async t => {
  await Promise.all([engineerFlow(t, "/?workspace", true), engineerFlow(t, "/?engineer&issue=DEMO-1", false)]);
});

test("canceling native creation leaves the source review pending", { timeout: 90_000 }, async t => {
  const fixture = scenario();
  const baseline = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const product = session("review-cancel");
  await openReview(product, origin, "/?issue=DEMO-1", false);
  await product("eval", "sessionStorage.setItem('cancelNextIssue', 'yes')");
  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  const review = await product("snapshot");
  assert.match(review, /Open Confluence/u);
  assert.match(review, /v10.*v11/u);
  assert.deepEqual(JSON.parse(await product("eval", "JSON.parse(sessionStorage.getItem('jiraResults'))")), [[]]);
  assert.deepEqual(fixture.state, baseline);
});
