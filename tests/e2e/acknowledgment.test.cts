const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { acknowledgment, waitForReview, warningAction, openApp, waitForSnapshot }: import("./support.cts").Tools = require("./support.cts");

type Browser = ReturnType<Awaited<ReturnType<typeof openApp>>["session"]>;

function createScenario() {
  const fixture = createForgeFixture({ sprintKeys: ["DEMO-2"] });
  fixture.version = 12;
  fixture.state = { revision: 1, items: [
    { id: "retention", type: "Requirement", title: "Audit retention", why: "Archive records after a month.", status: "Confirmed", keys: ["DEMO-5"], workScope: "linked", reviewed: 11, page: "55" },
    { id: "partner", type: "Decision", title: "Partner sign-off", owner: "Mina Park", why: "Obtain customer sign-off before release.", status: "Confirmed", keys: ["DEMO-1"], workScope: "linked", reviewed: 10, page: "55" },
  ] };
  return fixture;
}

async function click(browser: Browser, name: string, exact = false) {
  await browser("find", "role", "button", "click", "--name", name, ...(exact ? ["--exact"] : []));
}

async function openSurface(browser: Browser, origin: string, route: string, ready: string) {
  await browser("open", origin + route);
  await browser("wait", "--text", ready);
}

async function reviewCurrent(browser: Browser, title: string, version: number) {
  const action = warningAction(await browser("snapshot"), title);
  assert.ok(action);
  await browser("click", action.ref);
  const review = await waitForReview(browser, title);
  const confirm = acknowledgment(review, version);
  assert.ok(confirm);
  return confirm;
}

async function assertReader(origin: string, session: (role: string) => Browser, role: string, issue: string, title: string, landmark: string) {
  const reader = session(role);
  await openSurface(reader, origin, "/?engineer&issue=" + issue, title);
  const entry = await reader("find", "role", landmark, "text", "--name", title, "--exact");
  return entry;
}

async function assertReaders(origin: string, session: (role: string) => Browser) {
  const partner = await assertReader(origin, session, "partner-reader", "DEMO-2", "Partner sign-off", "article");
  assert.match(partner, /v13/u);
  assert.match(partner, /Reviewed/u);
  assert.match(partner, /Jordan Lee/u);
  assert.match(partner, /Obtain customer sign-off before release\./u);
  const retention = await assertReader(origin, session, "retention-reader", "DEMO-5", "Audit retention", "region");
  assert.match(retention, /v11/u);
  assert.match(retention, /v13/u);
  assert.match(retention, /Review needed/u);
}

async function openProductSprint(product: Browser, origin: string, fixture: ReturnType<typeof createScenario>) {
  const original = structuredClone(fixture.state);
  await openSurface(product, origin, "/", "Entire project");
  await click(product, "Active sprints");
  await product("wait", "--text", "Partner sign-off");
  const sprint = await product("snapshot");
  assert.match(sprint, /Partner sign-off/u);
  assert.doesNotMatch(sprint, /Audit retention/u);
  await reviewCurrent(product, "Partner sign-off", 12);
  await click(product, "Back", true);
  assert.deepEqual(fixture.state, original);
}

async function changeOwner(product: Browser, fixture: ReturnType<typeof createScenario>) {
  const original = structuredClone(fixture.state);
  await click(product, "Edit", true);
  await product("find", "label", "Owner name", "fill", "Jordan Lee");
  await click(product, "Save context");
  await product("wait", "--text", "Jordan Lee");
  const edited = structuredClone(fixture.state);
  const updated = edited.items.find(item => item.id === "partner");
  assert.equal(updated?.owner, "Jordan Lee");
  assert.equal(updated?.why, "Obtain customer sign-off before release.");
  const baselines = (state: typeof edited) => Object.fromEntries(state.items.map(item => [item.id, item.reviewed]));
  assert.deepEqual(baselines(edited), baselines(original));
  return edited;
}

async function rejectStaleAndRefresh(product: Browser, fixture: ReturnType<typeof createScenario>, edited: ReturnType<typeof createScenario>["state"]) {
  const confirm = await reviewCurrent(product, "Partner sign-off", 12);
  fixture.version = 13;
  await product("click", confirm);
  const result = await waitForSnapshot(product,
    page => /- alert\b|button "Active sprints"/.test(page),
    "Product needs a response after trying to review an older version");
  assert.deepEqual(fixture.state, edited);
  assert.match(result, /- alert\b/);
  const staleAlert = await product("find", "role", "alert", "text");
  assert.match(staleAlert, /refresh|reload/i);
  const reviewText = await product("find", "role", "main", "text");
  assert.ok(reviewText.includes(staleAlert.trim()), "The review landmark must include the recovery instruction");
  await click(product, "Back", true);
  await click(product, "Refresh", true);
  await product("wait", "--text", "v13");
}

async function acknowledgeCurrent(product: Browser, fixture: ReturnType<typeof createScenario>, id: string, version: number) {
  const acknowledged = structuredClone(fixture.state);
  const selected = acknowledged.items.find(item => item.id === id);
  assert.ok(selected);
  const warnings = await product("snapshot");
  assert.ok(warningAction(warnings, "Audit retention"));
  assert.ok(warningAction(warnings, "Partner sign-off"));
  await product("click", await reviewCurrent(product, selected.title, version));
  await product("wait", "--text", "Active sprints");
  selected.reviewed = version;
  assert.deepEqual(fixture.state.items, acknowledged.items);
}

test("Product acknowledges the current page version for only the selected entry among two visible warnings", { timeout: 90_000 }, async (t) => {
  const fixture = createScenario();
  const { origin, session } = await openApp(t, fixture);
  const product = session("acknowledgment");
  await openProductSprint(product, origin, fixture);
  const edited = await changeOwner(product, fixture);
  await rejectStaleAndRefresh(product, fixture, edited);
  await click(product, "Entire project");
  await product("wait", "--text", "Audit retention");
  await acknowledgeCurrent(product, fixture, "partner", 13);
  await assertReaders(origin, session);
  fixture.version = 14;
  await click(product, "Refresh", true);
  await product("wait", "--text", "v14");
  await acknowledgeCurrent(product, fixture, "retention", 14);
});
