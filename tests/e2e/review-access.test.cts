const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { waitForReview, waitForSnapshot, assertReviewComparison, captureNextLoad, capturedLoad, acknowledgment, warningAction, articles, inspectEngineerActions, openApp }: import("./support.cts").Tools = require("./support.cts");

type Browser = ReturnType<Awaited<ReturnType<typeof openApp>>["session"]>;

const reviewedVersion = 83_174_827;
const currentVersion = 94_736_281;
const restoredVersion = currentVersion + 1;
const protectedDetails = /Private page record|Private page rationale|Restricted contact|Example|(?<![\p{L}\d])55(?!\d)/iu;
const protectedVersions = new RegExp(`(?<!\\d)(?:${reviewedVersion}|${currentVersion})(?!\\d)`, "u");

async function redactedScreen(browser: Browser) {
  const snapshot = await browser("snapshot");
  const text = snapshot + "\n" + await browser("get", "text", "body");
  assert.doesNotMatch(text, protectedDetails);
  assert.doesNotMatch(text, protectedVersions);
  const controls = await inspectEngineerActions(browser, "After the source check fails", true);
  for (const { destination } of controls) {
    const url = decodeURIComponent(destination);
    assert.doesNotMatch(url, protectedDetails);
    assert.doesNotMatch(url, protectedVersions);
  }
  return snapshot;
}

function scenario(overrides?: Parameters<typeof createForgeFixture>[0]) {
  const fixture = createForgeFixture(overrides);
  fixture.version = currentVersion;
  fixture.state = { revision: 1, items: [
    { id: "protected", type: "Decision", title: "Private page record", why: "Private page rationale", owner: "Restricted contact", status: "Confirmed", keys: ["DEMO-1"], page: "55", reviewed: reviewedVersion },
    { id: "independent", type: "Requirement", title: "Public fallback", why: "Independent rationale remains readable.", status: "Confirmed", keys: ["DEMO-1"] },
  ] };
  return fixture;
}

async function openReview(browser: Browser, origin: string, route: string) {
  await browser("open", origin + route);
  if (route === "/" || route.includes("workspace")) {
    await browser("wait", "--text", "Entire project");
    await browser("find", "role", "button", "click", "--name", "Entire project");
  }
  await openWarning(browser);
}

async function openWarning(browser: Browser) {
  await browser("wait", "--text", "Private page record");
  const action = warningAction(await browser("snapshot"), "Private page record");
  assert.ok(action);
  await browser("click", action.ref);
  const review = await waitForReview(browser, "Private page record");
  assertReviewComparison(review, reviewedVersion, currentVersion);
}

async function checkScenario(t: import("node:test").TestContext, surface: string, route: string, failure: "denied" | "transient") {
  const fixture = scenario();
  const baseline = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const browser = session(`${surface}-${failure}`);
  await openReview(browser, origin, route);
  if (failure === "denied") { fixture.version = null; }
  else { fixture.sourceFailure = "server"; }
  await captureNextLoad(browser);
  await browser("find", "role", "button", "click", "--name", "Refresh");
  await browser("wait", "--text", "Independent rationale remains readable.");
  const delivered = await capturedLoad(browser);
  assert.equal(delivered.request.action, "load");
  assert.equal(delivered.response.sourceStatus, failure === "transient" ? "partial" : "complete");
  const response = JSON.stringify(delivered.response);
  assert.doesNotMatch(response, protectedDetails);
  assert.doesNotMatch(response, protectedVersions);
  const screen = await redactedScreen(browser);
  const affected = articles(screen).find(article => /\bDecision\b/u.test(article.content) && /\bDEMO-1\b/u.test(article.content));
  assert.ok(affected, screen);
  const notice = affected.name + "\n" + affected.content;
  assert.match(notice, /\b(?:source|Confluence)\b/iu);
  assert.match(notice, /\b(?:unavailable|inaccessible|restricted|do(?: not|n['’]t) (?:have access|let you)|could not|cannot|unable|access (?:is )?(?:needed|required|denied))\b/iu);
  assert.match(screen, /Independent rationale remains readable\./u);
  assert.deepEqual(fixture.state, baseline);
  fixture.version = restoredVersion;
  fixture.sourceFailure = "none";
  await browser("find", "role", "button", "click", "--name", "Refresh");
  await browser("wait", "--text", "Private page record");
  const restored = await browser("snapshot");
  assert.match(restored, /Review needed/u);
  assert.match(restored, /Independent rationale remains readable\./u);
  assert.ok(warningAction(restored, "Private page record"));
  assert.deepEqual(fixture.state, baseline);
}

test("sprint recovery closes a review that falls outside the active scope", async t => {
  const sprintKeys: string[] = [];
  const fixture = scenario({ sprintKeys });
  const { origin, session } = await openApp(t, fixture);
  const browser = session("sprint-review");
  const click = (name: string) => browser("find", "role", "button", "click", "--name", name, "--exact");
  await browser("open", origin + "/?workspace");
  await browser("wait", "--text", "Private page record");
  assert.equal((await browser("get", "text", "button[aria-pressed=true]")).trim(), "Entire project");
  await openWarning(browser);
  fixture.version = restoredVersion;
  await click("Refresh");
  const retained = await waitForSnapshot(browser, page => page.includes(String(restoredVersion)), "Expected the open review to receive the refreshed version");
  assert.equal(warningAction(retained, "Private page record"), undefined);
  assertReviewComparison(retained, reviewedVersion, restoredVersion);
  sprintKeys.push("DEMO-5");
  await click("Refresh");
  await browser("wait", "--text", "Logging");
  const sprint = await browser("snapshot");
  assert.match(sprint, /DEMO-5/u);
  assert.doesNotMatch(sprint, /Private page record/u);
  assert.equal((await browser("get", "text", "button[aria-pressed=true]")).trim(), "Active sprints");
  await click("Entire project");
  const project = await browser("snapshot");
  assert.ok(warningAction(project, "Private page record"), project);
  assert.match(project, /Independent rationale remains readable\./u);
});

for (const conflict of ["page", "storage"] as const) {
  test("a stale project review rechecks inherited matches after a " + conflict + " conflict", async t => {
    const sprintKeys = ["DEMO-2", "DEMO-3"];
    const fixture = scenario({ sprintKeys });
    const { origin, session } = await openApp(t, fixture);
    const browser = session("project-review-recheck");
    await openReview(browser, origin, "/");
    const original = await browser("snapshot");
    assert.match(original, /(?:button|link) "DEMO-2(?:\s|")/u);
    assert.match(original, /(?:button|link) "DEMO-3(?:\s|")/u);
    const confirm = acknowledgment(original, currentVersion);
    assert.ok(confirm);
    fixture.version = restoredVersion;
    if (conflict === "storage") fixture.state = { ...fixture.state, revision: fixture.state.revision + 1 };
    const concurrent = structuredClone(fixture.state);
    sprintKeys.shift();
    await browser("click", confirm);
    const refreshed = await waitForSnapshot(browser, page => /- alert\b/u.test(page), "Expected the conflict to finish rechecking the review");
    assertReviewComparison(refreshed, reviewedVersion, restoredVersion);
    assert.doesNotMatch(refreshed, /DEMO-2/u);
    assert.match(refreshed, /(?:button|link) "DEMO-3(?:\s|")/u);
    await browser("find", "role", "button", "click", "--name", "Back", "--exact");
    const returned = await browser("snapshot");
    assert.doesNotMatch(returned, /DEMO-2/u);
    assert.match(returned, /DEMO-1/u);
    assert.match(returned, /Public fallback/u);
    await browser("find", "role", "button", "click", "--name", "Active sprints", "--exact");
    const sprint = await browser("snapshot");
    assert.doesNotMatch(sprint, /DEMO-2/u);
    assert.match(sprint, /(?:button|link) "DEMO-3(?:\s|")/u);
    assert.equal(fixture.writeAttempts, 0);
    assert.deepEqual(fixture.state, concurrent);
  });
}

async function recoveryScreen(browser: Browser) {
  const snapshot = await waitForSnapshot(browser, page => /- alert\b/u.test(page), "Expected the workspace recovery screen");
  const text = snapshot + "\n" + await browser("get", "text", "body");
  assert.doesNotMatch(text, protectedDetails);
  assert.doesNotMatch(text, protectedVersions);
  assert.doesNotMatch(text, /Bridge disconnected|DEMO-2/u);
  assert.deepEqual([...snapshot.matchAll(/- (?:button|link) "([^"]*)"/gu)].map(match => match[1]), ["Retry"]);
}

for (const conflict of ["page", "storage"] as const) {
  test("lost issue access during review recheck after a " + conflict + " conflict offers read-only retry", async t => {
    let issueDenied = false;
    const fixture = scenario({ requestJira: (path, options, fallback) =>
      issueDenied && path.includes("/issue/DEMO-2?") ? { ok: false, status: 404 } : fallback(path, options),
    });
    const { origin, session } = await openApp(t, fixture);
    const browser = session("issue-review-recheck");
    await openReview(browser, origin, "/?issue=DEMO-2");
    const original = await waitForReview(browser, "Private page record");
    assert.match(original, /(?:button|link) "DEMO-2(?:\s|")/u);
    const confirm = acknowledgment(original, currentVersion);
    assert.ok(confirm);
    fixture.version = restoredVersion;
    if (conflict === "storage") fixture.state = { ...fixture.state, revision: fixture.state.revision + 1 };
    const concurrent = structuredClone(fixture.state);
    const requests: unknown[] = [];
    fixture.call = new Proxy(fixture.call, {
      async apply(target, receiver, args: Parameters<typeof fixture.call>) {
        const action = args[0]?.action;
        requests.push(action);
        const result = await Reflect.apply(target, receiver, args);
        if (action === "review") issueDenied = true;
        return result;
      },
    });
    await browser("click", confirm);
    await recoveryScreen(browser);
    assert.ok(requests.includes("load"));
    assert.deepEqual(fixture.state, concurrent);
    issueDenied = false;
    await browser("find", "role", "button", "click", "--name", "Retry");
    await browser("wait", "--text", "Private page record");
    assert.ok(warningAction(await browser("snapshot"), "Private page record"));
    assert.deepEqual(requests.filter(action => action !== "load"), ["review"]);
    assert.equal(fixture.writeAttempts, 0);
    assert.deepEqual(fixture.state, concurrent);
  });
}

test("a failed project review recheck clears protected details and exposes only retry", async t => {
  const sprintKeys = ["DEMO-2"];
  const fixture = scenario({ sprintKeys });
  const baseline = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const browser = session("project-review-recheck-failure");
  await openReview(browser, origin, "/");
  const confirm = acknowledgment(await browser("snapshot"), currentVersion);
  assert.ok(confirm);
  fixture.version = restoredVersion;
  sprintKeys.length = 0;
  const call = fixture.call;
  let failLoad = true;
  fixture.call = new Proxy(call, {
    apply(target, receiver, args: Parameters<typeof fixture.call>) {
      if (failLoad && args[0]?.action === "load") throw new Error("Bridge disconnected during recheck");
      return Reflect.apply(target, receiver, args);
    },
  });
  await browser("click", confirm);
  await recoveryScreen(browser);
  assert.deepEqual(fixture.state, baseline);
  failLoad = false;
  await browser("find", "role", "button", "click", "--name", "Retry");
  await browser("wait", "--text", "Private page record");
  assert.doesNotMatch(await browser("snapshot"), /DEMO-2/u);
  assert.deepEqual(fixture.state, baseline);
});

test("a dropped project review acknowledgment clears protected details without replay", async t => {
  const fixture = scenario();
  const { origin, session } = await openApp(t, fixture);
  const browser = session("dropped-review-acknowledgment");
  await openReview(browser, origin, "/");
  const confirm = acknowledgment(await browser("snapshot"), currentVersion);
  assert.ok(confirm);
  const requests: unknown[] = [];
  fixture.call = new Proxy(fixture.call, {
    async apply(target, receiver, args: Parameters<typeof fixture.call>) {
      requests.push(args[0]?.action);
      const result = await Reflect.apply(target, receiver, args);
      if (args[0]?.action === "review") {
        fixture.version = null;
        throw new Error("Bridge disconnected after acknowledgment");
      }
      return result;
    },
  });
  await browser("click", confirm);
  await recoveryScreen(browser);
  assert.equal(fixture.writeAttempts, 1);
  const persisted = structuredClone(fixture.state);
  assert.equal(persisted.revision, 2);
  assert.equal(persisted.items.find(item => item.id === "protected")?.reviewed, currentVersion);
  await browser("find", "role", "button", "click", "--name", "Retry");
  const loaded = await waitForSnapshot(browser, page => /button "Refresh"(?![^\n]*disabled)/u.test(page), "Expected Retry to finish reading the workspace");
  assert.match(loaded, /Public fallback/u);
  assert.doesNotMatch(loaded, protectedDetails);
  assert.doesNotMatch(loaded, protectedVersions);
  assert.ok(requests.includes("load"));
  assert.deepEqual(requests.filter(action => action !== "load"), ["review"]);
  assert.equal(fixture.writeAttempts, 1);
  assert.deepEqual(fixture.state, persisted);
});

test("a failed refresh cannot keep or reopen protected review details", async t => {
  const fixture = scenario();
  const { origin, session } = await openApp(t, fixture);
  const browser = session("review-disconnect");
  await openReview(browser, origin, "/?engineer&issue=DEMO-1");
  const call = fixture.call;
  fixture.call = () => { throw new Error("Connection lost"); };
  await browser("find", "role", "button", "click", "--name", "Refresh");
  await browser("wait", "--text", "Retry");
  await redactedScreen(browser);
  fixture.call = call;
  await browser("find", "role", "button", "click", "--name", "Retry");
  await browser("wait", "--text", "Private page record");
  assert.match(await browser("snapshot"), /Independent rationale remains readable\./u);
});

test("a failed workspace read after acknowledgment closes the protected review", async t => {
  const fixture = scenario();
  const { origin, session } = await openApp(t, fixture);
  const browser = session("product");
  await openReview(browser, origin, "/");
  fixture.call = new Proxy(fixture.call, {
    apply(target, receiver, args: Parameters<typeof fixture.call>) {
      if (args[0]?.action === "load") throw new Error("Connection lost after review was saved");
      return Reflect.apply(target, receiver, args);
    },
  });
  const confirm = acknowledgment(await browser("snapshot"), currentVersion);
  assert.ok(confirm);
  await browser("click", confirm);
  await browser("wait", "--text", "Retry");
  await redactedScreen(browser);
  assert.deepEqual(fixture.state.items.find(item => item.id === "protected")?.reviewed, currentVersion);
});

test("open project and issue reviews discard page details when access is lost or unavailable", { timeout: 120_000 }, async t => {
  const cases = [
    ["project", "/?engineer&workspace", "denied"], ["project", "/?engineer&workspace", "transient"],
    ["issue", "/?engineer&issue=DEMO-1", "denied"], ["issue", "/?engineer&issue=DEMO-1", "transient"],
  ] as const;
  const results = await Promise.allSettled(cases.map(([surface, route, failure]) => checkScenario(t, surface, route, failure)));
  for (const result of results) if (result.status === "rejected") throw result.reason;
});
