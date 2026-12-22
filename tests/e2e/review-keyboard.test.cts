const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { acknowledgment, assertReviewComparison, waitForReview, openApp, waitForSnapshot }: import("./support.cts").Tools = require("./support.cts");

const { assertVisibleFocus, assertReadableTitle }: import("./review-visibility.cts").Tools = require("./review-visibility.cts");

type Browser = ReturnType<Awaited<ReturnType<typeof openApp>>["session"]>;
type FocusedAction = { name: string; snapshot: string };
const title = "Partner compatibility requirement with a very long unbroken marker abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function scenario() {
  const fixture = createForgeFixture();
  fixture.version = 11;
  fixture.state = { revision: 1, items: [
    { id: "decision-one", type: "Decision", title, why: "Keep the partner validation window.", status: "Confirmed", keys: ["DEMO-2"], workScope: "linked", reviewed: 10, page: "55" },
    { id: "decision-two", type: "Decision", title, why: "Keep the second validation window.", status: "Confirmed", keys: ["DEMO-2"], workScope: "linked", reviewed: 9, page: "55" },
  ] };
  return fixture;
}

const focusedHeading = "document.activeElement.matches('h1, h2, h3, [role=heading]')";
const reload = /\b(?:refresh|reload)\b/iu;
const back = /\b(?:back|return)\b/iu;
const source = /\bExample\b/u;

async function focusedAction(browser: Browser): Promise<FocusedAction | undefined> {
  if ((await browser("eval", "document.activeElement === document.body")).trim() === "true") return undefined;
  const snapshot = await browser("snapshot", "-s", ":focus");
  const name = snapshot.match(/^- (?:button|link) "([^"]+)"/u)?.[1];
  return name ? { name, snapshot } : undefined;
}

async function assertReviewFocus(browser: Browser, description: string) {
  const heading = (await browser("eval", focusedHeading)).trim() === "true";
  const action = heading ? undefined : await focusedAction(browser);
  assert.ok(heading || (action && !/\[disabled\b/u.test(action.snapshot)), "Expected a heading or available action on " + description);
  await assertVisibleFocus(browser, description);
}

async function tabTo(browser: Browser, name: RegExp, inContext?: (snapshot: string) => boolean | Promise<boolean>, attempts = 32): Promise<FocusedAction> {
  assert.ok(attempts, "Unreachable control: " + String(name));
  await browser("press", "Tab");
  const action = await focusedAction(browser);
  if (action && name.test(action.name) && (!inContext || await inContext(action.snapshot))) return action;
  return tabTo(browser, name, inContext, attempts - 1);
}

function warningControl(reviewed: number, current = 11) {
  return `(() => {
    const target = document.activeElement;
    const warning = target.closest('section[aria-label], section[aria-labelledby], [role=region]');
    const versions = warning?.innerText.match(/\\b(?:v|version\\s+)\\d+\\b/giu)?.map(text => Number(text.match(/\\d+/)[0]));
    return Boolean(target.matches('button:enabled, [role=button]:not([aria-disabled=true])') &&
      versions?.includes(${reviewed}) && versions.includes(${current}));
  })()`;
}

async function openReview(browser: Browser, url: string, reviewed: number) {
  await browser("set", "viewport", "320", "700");
  await browser("open", url);
  await browser("wait", "--text", title);
  const issue = await browser("snapshot");
  assert.match(issue, /\bDirect\b/);
  assert.doesNotMatch(issue, /button "Active sprints"/);
  await assertReadableTitle(browser, title);
  const warning = await tabTo(browser, /./u, async () => (await browser("eval", warningControl(reviewed))).trim() === "true");
  await browser("press", "Enter");
  assertReviewComparison(await waitForReview(browser, title), reviewed, 11);
  await assertReadableTitle(browser, title, true);
  assert.equal((await browser("eval", focusedHeading)).trim(), "true");
  await assertVisibleFocus(browser, "the review heading");
  return warning.name;
}

function holdRequest(fixture: import("../support/forge.cts").ForgeFixture, action: "load" | "review", failure = false) {
  const call = fixture.call;
  const started = Promise.withResolvers<void>(), release = Promise.withResolvers<void>();
  let count = 0;
  fixture.call = new Proxy(call, {
    async apply(target, thisArg, args: Parameters<typeof call>) {
      if (args[0]?.action === action) {
        count += 1;
        started.resolve();
        await release.promise;
        if (failure) throw new Error("The project context could not be refreshed.");
      }
      return Reflect.apply(target, thisArg, args);
    },
  });
  return {
    count: () => count,
    async wait() {
      const timer = setTimeout(() => started.reject(new Error("Missing " + action + " request")), 5000);
      try { await started.promise; } finally { clearTimeout(timer); }
    },
    resume: () => release.resolve(),
    finish() {
      release.resolve();
      fixture.call = call;
    },
  };
}

async function leaveDuringRefresh(browser: Browser, request: ReturnType<typeof holdRequest>, checkControls = false) {
  await tabTo(browser, reload);
  if (checkControls) await assertVisibleFocus(browser, "Refresh");
  await browser("press", "Enter");
  await request.wait();
  await tabTo(browser, back);
  if (checkControls) await assertVisibleFocus(browser, "Back");
  await browser("press", "Enter");
  await browser("wait", "--fn", focusedHeading);
  await assertVisibleFocus(browser, "the issue heading during refresh");
}

async function assertRetry(browser: Browser) {
  await browser("wait", "--fn", "document.querySelector('[role=alert]') && document.querySelector('button:enabled')");
  assert.match((await focusedAction(browser))?.name ?? "", /\b(?:retry|try again)\b/iu, "The failed load should focus Retry");
  await assertVisibleFocus(browser, "Retry");
}

async function loseSource(browser: Browser, url: string, fixture: ReturnType<typeof scenario>, removedId?: string) {
  const items = fixture.state.items;
  await openReview(browser, url, 9);
  const refresh = holdRequest(fixture, "load");
  try {
    await leaveDuringRefresh(browser, refresh);
    await tabTo(browser, source, async () => (await browser("eval", `document.activeElement.closest('article')?.innerText.includes('Keep the partner validation window.')`)).trim() === "true");
    await browser("eval", "window.prefaceSource = document.activeElement; true");
    if (removedId) fixture.state.items = items.filter(item => item.id !== removedId);
    else fixture.version = null;
    refresh.resume();
    await browser("wait", "--fn", "!window.prefaceSource.isConnected");
    assert.equal((await browser("eval", focusedHeading)).trim(), "true", "Focus should recover to the issue heading when its source control disappears");
    await assertVisibleFocus(browser, "the issue heading after a source control disappears");
    if (removedId) await tabTo(browser, /./u, async () => (await browser("eval", warningControl(9))).trim() === "true");
    else assert.match(await browser("snapshot"), /Source unavailable/iu);
  } finally {
    refresh.finish();
    fixture.version = 11;
    fixture.state.items = items;
  }
}

test("keyboard users can review a narrow issue panel and return to the originating warning", { timeout: 120_000 }, async t => {
  const fixture = scenario();
  const { origin, session } = await openApp(t, fixture);
  const engineer = session("review-keyboard-engineer");
  const engineerUrl = origin + "/?engineer";
  await openReview(engineer, engineerUrl, 9);
  await tabTo(engineer, /\b(?:open )?Confluence\b/iu);
  await assertVisibleFocus(engineer, "Open Confluence");
  await engineer("press", "Enter");
  assert.equal((await engineer("get", "text", "#bridge-destination")).trim(), "/wiki/pages/viewpage.action?pageId=55");

  const refresh = holdRequest(fixture, "load");
  try {
    await leaveDuringRefresh(engineer, refresh, true);
    await tabTo(engineer, source);
    await engineer("eval", "window.prefaceSource = document.activeElement; true");
    refresh.resume();
    await engineer("wait", "--load", "networkidle");
    assert.equal((await engineer("eval", "document.activeElement === window.prefaceSource")).trim(), "true", "Refresh should preserve the same focused source control");
  } finally {
    refresh.finish();
  }

  const warningName = await openReview(engineer, engineerUrl, 9);
  const returnRefresh = holdRequest(fixture, "load");
  try {
    await leaveDuringRefresh(engineer, returnRefresh);
    returnRefresh.resume();
    await engineer("wait", "--load", "networkidle");
    assert.equal((await engineer("eval", warningControl(9))).trim(), "true");
    assert.equal((await focusedAction(engineer))?.name, warningName);
    await assertVisibleFocus(engineer, "the originating warning");
  } finally {
    returnRefresh.finish();
  }

  await loseSource(engineer, engineerUrl, fixture);
  await loseSource(engineer, engineerUrl, fixture, "decision-one");

  await openReview(engineer, engineerUrl, 9);
  const failedRefresh = holdRequest(fixture, "load", true);
  try {
    await leaveDuringRefresh(engineer, failedRefresh);
    failedRefresh.resume();
    await assertRetry(engineer);
  } finally {
    failedRefresh.finish();
  }
  const retried = holdRequest(fixture, "load", true);
  try {
    await engineer("press", "Enter");
    await retried.wait();
    retried.resume();
    await assertRetry(engineer);
  } finally {
    retried.finish();
  }
  await engineer("press", "Enter");
  await engineer("wait", "--text", "Direct");
  assert.equal((await engineer("eval", `${focusedHeading} || ${warningControl(9)}`)).trim(), "true", "Retry should restore a useful position in the recovered issue");
  await assertVisibleFocus(engineer, "the recovered issue");

  const product = session("review-keyboard-product");
  await openReview(product, origin + "/?issue=DEMO-2", 10);
  await tabTo(product, /./u, snapshot => Boolean(acknowledgment(snapshot, 11)));
  const review = holdRequest(fixture, "review");
  try {
    await product("press", "Enter");
    await review.wait();
    await product("press", "Enter");
    assert.equal(review.count(), 1);
    review.resume();
    await product("wait", "--fn", "document.activeElement.matches('h1, [role=heading][aria-level=\"1\"]')");
    await assertVisibleFocus(product, "the issue heading after acknowledgment");
    assert.equal(review.count(), 1);
    assert.equal(fixture.state.items.find(item => item.id === "decision-one")?.reviewed, 11);
    assert.equal(fixture.state.items.find(item => item.id === "decision-two")?.reviewed, 9);
  } finally {
    review.finish();
  }
});

test("keyboard focus stays usable through an in-place refresh and a rejected acknowledgment", { timeout: 90_000 }, async t => {
  const fixture = scenario();
  const { origin, session } = await openApp(t, fixture);
  const product = session("review-keyboard-recovery");
  await openReview(product, origin + "/?issue=DEMO-2", 10);

  const refresh = holdRequest(fixture, "load");
  try {
    await tabTo(product, reload);
    await product("press", "Enter");
    await refresh.wait();
    await assertReviewFocus(product, "the review while Refresh is pending");
    await tabTo(product, back);
    await product("eval", "window.prefaceBack = document.activeElement; true");
    fixture.version = 12;
    refresh.resume();
    const updated = await waitForSnapshot(product, page => Boolean(acknowledgment(page, 12)), "Expected the open review to show the refreshed version");
    assertReviewComparison(updated, 10, 12);
    assert.equal((await product("eval", "document.activeElement === window.prefaceBack")).trim(), "true", "Refresh should preserve focus on Back");
    await assertVisibleFocus(product, "Back in the refreshed review");
  } finally {
    refresh.finish();
  }

  const stale = holdRequest(fixture, "review");
  try {
    await tabTo(product, /./u, snapshot => Boolean(acknowledgment(snapshot, 12)));
    await product("press", "Enter");
    await stale.wait();
    await assertReviewFocus(product, "the review while acknowledgment is pending");
    await product("press", "Enter");
    fixture.version = 13;
    stale.resume();
    const rejected = await waitForSnapshot(product, page => /- alert\b/u.test(page), "Expected the stale acknowledgment to be rejected");
    assertReviewComparison(rejected, 10, 12);
    assert.match(await product("find", "role", "alert", "text"), /refresh|reload/iu);
    await assertReviewFocus(product, "the review after a stale acknowledgment");
    assert.equal(stale.count(), 1);
    assert.equal(fixture.state.items.find(item => item.id === "decision-one")?.reviewed, 10);
  } finally {
    stale.finish();
  }
  await tabTo(product, back);
  await product("press", "Enter");
  assert.equal((await product("eval", warningControl(10, 12))).trim(), "true");
  await assertVisibleFocus(product, "the originating warning after Back");
});
