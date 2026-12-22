const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const {
  acknowledgment, assertCreatedIssue, jiraResults, openApp, warningAction, waitForReview, waitForSnapshot,
}: import("./support.cts").Tools = require("./support.cts");

type Failure = (diagnostic: string, reply: unknown) => unknown;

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
      if (shouldDrop(action)) return failure(diagnostic, result);
      return result;
    },
  });
  return actions;
}

test("Retry after a refused review hides bridge diagnostics and reads restored access", { timeout: 90_000 },
  t => retryReview(t, rejectCall));
test("Retry rejects an incomplete page-backed row after a refused review", { timeout: 90_000 },
  t => retryReview(t, rejectCall, true));
test("Retry hides a protected title returned in a malformed error", { timeout: 90_000 },
  t => retryReview(t, diagnostic => ({ error: [diagnostic] })));
test("A malformed notice cannot render protected diagnostics as a workspace", { timeout: 90_000 },
  t => retryReview(t, diagnostic => ({
    project: "12", revision: 1, admin: true, hidden: false, current: null, sourceStatus: "complete",
    associationStatus: "complete", items: [], sprint: [], notice: [diagnostic],
  })));

async function retryReview(t: import("node:test").TestContext, failure: Failure, incompletePage = false) {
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
  let returnIncomplete = incompletePage;
  if (incompletePage) {
    const call = fixture.call;
    fixture.call = new Proxy(call, {
      async apply(target, receiver, args: Parameters<typeof fixture.call>) {
        const result = await Reflect.apply(target, receiver, args);
        if (returnIncomplete && (args[0]?.action ?? "load") === "load" && "items" in result && Array.isArray(result.items)) {
          result.items = result.items.map((item: unknown) => {
            if (!item || typeof item !== "object" || Array.isArray(item) || !("id" in item) || item.id !== "decision")
              return item;
            return {
              ...item,
              title: initial.items[0].title,
              why: initial.items[0].why,
              page: initial.items[0].page,
              restricted: false,
              source: undefined,
              freshness: undefined,
            };
          });
        }
        return result;
      },
    });
  }
  await retry();
  if (incompletePage) {
    const incomplete = await waitForSnapshot(product, page => /Private release decision|\n\s*- alert\b/u.test(page),
      "Expected Retry to either reject or render the incomplete page-backed row");
    assert.doesNotMatch(incomplete, protectedText);
    assert.match(incomplete, /button "Retry"/u);
    returnIncomplete = false;
    await retry();
  }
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

test("Only a confirmed save clears the pending Jira issue", { timeout: 90_000 }, async t => {
  const fixture = createForgeFixture();
  const title = "Private rollout decision";
  fixture.state = { revision: 1, items: [
    { id: "decision", type: "Decision", title, why: "Keep the rollout in stages.",
      status: "Confirmed", keys: ["DEMO-1"], workScope: "linked" },
  ] };
  const initial = structuredClone(fixture.state);
  let mixed = true, failReload = false;
  const actions: unknown[] = [];
  fixture.call = new Proxy(fixture.call, {
    async apply(handler, receiver, args: Parameters<typeof fixture.call>) {
      const action = args[0]?.action ?? "load";
      actions.push(action);
      const result = await Reflect.apply(handler, receiver, args);
      if (action === "load" && failReload) return null;
      if (action === "linkCreated" && mixed) return { items: [], sprint: [], saved: true };
      return { body: result, metadata: { rateLimitProperties: { rateLimitRemaining: 10 } } };
    },
  });

  const { origin, session } = await openApp(t, fixture);
  const product = session("mixed-link-response");
  const click = (name: string) => product("find", "role", "button", "click", "--name", name, "--exact");
  await product("open", origin);
  await product("wait", "--text", title);
  await click("Create Jira issue");
  await product("wait", "--text", "Confirm new issue link");

  fixture.failNextWrite = "before";
  await click("Confirm link");
  const refused = await waitForSnapshot(product,
    page => /alert|heading "Project context"/u.test(page),
    "The mutation must settle before checking the pending issue");
  assert.match(refused, /alert/u);
  assert.doesNotMatch(refused, /Private rollout decision|Keep the rollout in stages|button "Confirm link"(?![^\n]*disabled)/u);
  assert.match(refused, /button "Refresh before retry"/u);
  assert.match(refused, /button "Cancel"/u);
  await assertCreatedIssue(product, "23", "DEMO-2");
  assert.deepEqual(await jiraResults(product), [["23"]]);
  assert.equal(fixture.writeAttempts, 1);
  assert.deepEqual(fixture.state, initial);

  mixed = false;
  await click("Refresh before retry");
  await product("wait", "--text", title);
  await assertCreatedIssue(product, "23", "DEMO-2");
  failReload = true;
  await click("Confirm link");
  await product("wait", "[role=alert]");
  const unrefreshed = await product("snapshot");
  assert.doesNotMatch(unrefreshed, /Confirm new issue link|Private rollout decision/u);
  assert.match(unrefreshed, /button "Retry"/u);
  const persisted = structuredClone(fixture.state);
  assert.equal(persisted.revision, 2);
  assert.deepEqual(persisted.items[0].keys.toSorted(), ["DEMO-1", "DEMO-2"]);
  assert.equal(fixture.writeAttempts, 2);

  failReload = false;
  await click("Retry");
  await product("wait", "--text", title);
  assert.doesNotMatch(await product("snapshot"), /Confirm new issue link/u);
  assert.deepEqual(actions.filter(action => action !== "load"), ["linkCreated", "linkCreated"]);
  assert.deepEqual(fixture.state, persisted);
  assert.equal(fixture.writeAttempts, 2);
  assert.deepEqual(await jiraResults(product), [["23"]]);
});

test("A restricted card cannot display private title or rationale from its reply", { timeout: 90_000 }, async t => {
  const fixture = createForgeFixture();
  const title = "Private launch decision";
  const why = "Use the protected rollout plan.";
  fixture.state = { revision: 1, items: [{
    id: "decision", type: "Decision", title, why, status: "Confirmed", keys: ["DEMO-1"], page: "55",
  }] };
  fixture.version = null;
  let corrupt = true;
  interruptResponse(fixture, action => corrupt && action === "load", (diagnostic, reply) => {
    if (!reply || typeof reply !== "object" || !("items" in reply) || !Array.isArray(reply.items)) return reply;
    return {
      ...reply,
      items: reply.items.map((row: unknown) => row && typeof row === "object" && "restricted" in row && row.restricted === true
        ? { ...row, title: diagnostic, why }
        : row),
    };
  }, title);
  const { origin, session } = await openApp(t, fixture);
  const product = session("restricted-workspace-reply");
  await product("open", origin);
  await product("wait", "article");
  assert.doesNotMatch(await product("snapshot"), /Private launch decision|protected rollout plan/u);

  corrupt = false;
  fixture.version = 11;
  await product("find", "role", "button", "click", "--name", "Refresh", "--exact");
  await product("wait", "--text", title);
  assert.match(await product("snapshot"), /protected rollout plan/u);
  assert.equal(fixture.writeAttempts, 0);
});
