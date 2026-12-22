const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const {
  acknowledgment, jiraResults, openApp, warningAction, waitForReview,
}: import("./support.cts").Tools = require("./support.cts");

type Failure = (diagnostic: string) => unknown;

function rejectCall(diagnostic: string): never {
  throw new Error(diagnostic);
}

function interruptResponse(
  fixture: import("../support/forge.cts").ForgeFixture,
  shouldDrop: (action: unknown) => boolean,
  failure: Failure,
  diagnostic: string,
) {
  const actions: unknown[] = [];
  fixture.call = new Proxy(fixture.call, {
    async apply(handler, receiver, args: Parameters<typeof fixture.call>) {
      const action = args[0]?.action ?? "load";
      actions.push(action);
      const result = await Reflect.apply(handler, receiver, args);
      if (shouldDrop(action)) return failure(diagnostic);
      return result;
    },
  });
  return actions;
}

test("Retry after a refused review hides bridge diagnostics and reads restored access", { timeout: 90_000 },
  t => retryReview(t, rejectCall));
test("Retry hides a protected title returned in a malformed error", { timeout: 90_000 },
  t => retryReview(t, diagnostic => ({ error: [diagnostic] })));

async function retryReview(t: import("node:test").TestContext, failure: Failure) {
  const fixture = createForgeFixture();
  fixture.version = 12;
  fixture.state = { revision: 1, items: [
    { id: "decision", type: "Decision", title: "Private release decision", why: "Private release rationale.",
      status: "Confirmed", keys: ["DEMO-1"], workScope: "linked", reviewed: 11, page: "55" },
  ] };
  const initial = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const product = session("review-bridge-failure");
  await product("open", origin + "/?issue=DEMO-1");
  await product("wait", "--text", "Private release decision");
  const reviewAction = warningAction(await product("snapshot"), "Private release decision");
  assert.ok(reviewAction);
  await product("click", reviewAction.ref);
  const confirm = acknowledgment(await waitForReview(product, "Private release decision"), fixture.version);
  assert.ok(confirm);

  let dropLoad = true;
  const actions = interruptResponse(fixture, action => dropLoad && action === "load", failure,
    "Bridge routing trace for Private release decision");
  fixture.version = null;
  await product("click", confirm);
  await product("wait", "[role=alert]");
  const protectedText = /Bridge routing trace|Private release decision|Private release rationale|Example|\bv1[12]\b/iu;
  assert.doesNotMatch(await product("snapshot"), protectedText);
  const retry = () => product("find", "role", "button", "click", "--name", "Retry", "--exact");

  await retry();
  await product("wait", "[role=alert]");
  assert.doesNotMatch(await product("get", "text", "body"), protectedText);
  assert.ok(actions.includes("load"));
  assert.deepEqual(actions.filter(kind => kind !== "load"), ["review"]);
  assert.equal(fixture.writeAttempts, 0);
  assert.deepEqual(fixture.state, initial);

  dropLoad = false;
  fixture.version = 13;
  await retry();
  await product("wait", "--text", "Private release decision");
  const recovered = await product("snapshot");
  assert.ok(warningAction(recovered, "Private release decision"));
  assert.doesNotMatch(recovered, /Bridge routing trace/u);
  assert.deepEqual(actions.filter(kind => kind !== "load"), ["review"]);
  assert.equal(fixture.writeAttempts, 0);
  assert.deepEqual(fixture.state, initial);
}

test("A dropped link confirmation hides bridge diagnostics and recovers the existing Jira issue", { timeout: 90_000 },
  t => retryLink(t, rejectCall));
test("A malformed confirmation body stays private while Product recovers the saved link", { timeout: 90_000 },
  t => retryLink(t, diagnostic => ({ body: diagnostic })));

async function retryLink(t: import("node:test").TestContext, failure: Failure) {
  const fixture = createForgeFixture();
  fixture.state = { revision: 1, items: [
    { id: "decision", type: "Decision", title: "Private rollout decision", why: "Keep the rollout in stages.",
      status: "Confirmed", keys: ["DEMO-1"], workScope: "linked" },
  ] };
  const { origin, session } = await openApp(t, fixture);
  const product = session("link-bridge-failure");
  const click = (name: string) => product("find", "role", "button", "click", "--name", name, "--exact");
  await product("open", origin);
  await product("wait", "--text", "Private rollout decision");
  await click("Create Jira issue");
  await product("wait", "--text", "Confirm new issue link");
  assert.deepEqual(await jiraResults(product), [["23"]]);

  let dropConfirmation = true;
  const actions = interruptResponse(fixture, action => dropConfirmation && action === "linkCreated", failure,
    "Bridge routing trace for Private rollout decision");
  await click("Confirm link");
  await product("wait", "[role=alert]");
  const refused = await product("snapshot");
  assert.doesNotMatch(refused, /Bridge routing trace|Private rollout decision|Keep the rollout in stages/iu);
  assert.doesNotMatch(refused, /button "Confirm link"(?![^\n]*disabled)/u);
  assert.match(refused, /button "Refresh before retry"/u);
  const persisted = structuredClone(fixture.state);
  assert.equal(persisted.revision, 2);
  assert.deepEqual(persisted.items[0].keys.toSorted(), ["DEMO-1", "DEMO-2"]);
  assert.equal(fixture.writeAttempts, 1);

  dropConfirmation = false;
  await click("Refresh before retry");
  await product("wait", "--text", "Private rollout decision");
  assert.ok(actions.includes("load"));
  assert.deepEqual(actions.filter(kind => kind !== "load"), ["linkCreated"]);
  assert.deepEqual(fixture.state, persisted);
  assert.equal(fixture.writeAttempts, 1);
  await click("Confirm link");
  await product("wait", "--text", "Project context");
  assert.doesNotMatch(await product("snapshot"), /Bridge routing trace|Confirm new issue link/u);
  assert.deepEqual(await jiraResults(product), [["23"]]);
  assert.deepEqual(fixture.state, persisted);
  assert.equal(fixture.writeAttempts, 1);
}
