const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { warningAction, openApp }: import("./support.cts").Tools = require("./support.cts");

type Browser = ReturnType<Awaited<ReturnType<typeof openApp>>["session"]>;

function scenario() {
  const fixture = createForgeFixture();
  fixture.version = 11;
  fixture.state = { revision: 1, items: [
    { id: "protected", type: "Decision", title: "Private page record", why: "Private page rationale", status: "Confirmed", keys: ["DEMO-1"], page: "55", reviewed: 10 },
    { id: "independent", type: "Requirement", title: "Public fallback", why: "Independent rationale remains readable.", status: "Confirmed", keys: ["DEMO-1"] },
  ] };
  return fixture;
}

async function openReview(browser: Browser, origin: string, route: string) {
  await browser("open", origin + route);
  if (route.includes("workspace")) {
    await browser("wait", "--text", "Entire project");
    await browser("find", "role", "button", "click", "--name", "Entire project");
  }
  await browser("wait", "--text", "Private page record");
  const action = warningAction(await browser("snapshot"), "Private page record");
  assert.ok(action);
  await browser("click", action.ref);
  await browser("wait", "--text", "Open Confluence");
  assert.match(await browser("snapshot"), /\bv10\b.*\bv11\b/u);
}

async function checkScenario(t: import("node:test").TestContext, surface: string, route: string, failure: "denied" | "transient") {
  const fixture = scenario();
  const baseline = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const browser = session(`${surface}-${failure}`);
  await openReview(browser, origin, route);
  if (failure === "denied") { fixture.version = null; }
  else { fixture.sourceFailure = "server"; }
  const response = route.includes("workspace")
    ? await fixture.call({}, undefined, "engineer")
    : await fixture.call({}, { id: "DEMO-1" }, "engineer");
  assert.equal(response.sourceStatus, failure === "transient" ? "partial" : "complete");
  assert.doesNotMatch(JSON.stringify(response), /Private page record|Private page rationale|Example|pageId|"55"|"reviewed"/iu);
  await browser("find", "role", "button", "click", "--name", "Refresh");
  await browser("wait", "--text", "Independent rationale remains readable.");
  const screen = await browser("snapshot");
  assert.doesNotMatch(screen, /Private page record|Private page rationale|Example|\bv10\b|\bv11\b|Open Confluence/iu);
  assert.match(screen, /Source unavailable|Some source pages could not be checked/u);
  assert.match(screen, /Independent rationale remains readable\./u);
  assert.deepEqual(fixture.state, baseline);
  fixture.version = 12;
  fixture.sourceFailure = "none";
  await browser("find", "role", "button", "click", "--name", "Refresh");
  await browser("wait", "--text", "Private page record");
  const restored = await browser("snapshot");
  assert.match(restored, /Review needed/u);
  assert.match(restored, /Independent rationale remains readable\./u);
  assert.doesNotMatch(restored, /Open Confluence/u);
  assert.deepEqual(fixture.state, baseline);
}

test("a failed refresh cannot keep or reopen protected review details", async t => {
  const fixture = scenario();
  const { origin, session } = await openApp(t, fixture);
  const browser = session("review-disconnect");
  await openReview(browser, origin, "/?engineer&issue=DEMO-1");
  const call = fixture.call;
  fixture.call = () => { throw new Error("Connection lost"); };
  await browser("find", "role", "button", "click", "--name", "Refresh");
  await browser("wait", "--text", "Retry");
  assert.doesNotMatch(await browser("snapshot"), /Private page record|Private page rationale|Open Confluence|\bv10\b|\bv11\b/iu);
  fixture.call = call;
  await browser("find", "role", "button", "click", "--name", "Retry");
  await browser("wait", "--text", "Private page record");
  assert.match(await browser("snapshot"), /Independent rationale remains readable\./u);
});

test("open project and issue reviews discard page details when access is lost or unavailable", { timeout: 120_000 }, async t => {
  const cases = [
    ["project", "/?engineer&workspace", "denied"], ["project", "/?engineer&workspace", "transient"],
    ["issue", "/?engineer&issue=DEMO-1", "denied"], ["issue", "/?engineer&issue=DEMO-1", "transient"],
  ] as const;
  const results = await Promise.allSettled(cases.map(([surface, route, failure]) => checkScenario(t, surface, route, failure)));
  for (const result of results) if (result.status === "rejected") throw result.reason;
});
