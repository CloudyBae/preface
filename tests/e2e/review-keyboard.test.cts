const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { acknowledgment, assertReviewComparison, waitForReview, openApp, waitForSnapshot }: import("./support.cts").Tools = require("./support.cts");

const { assertVisibleFocus, assertReadableTitle }: import("./review-visibility.cts").Tools = require("./review-visibility.cts");

type Browser = ReturnType<Awaited<ReturnType<typeof openApp>>["session"]>;
type FocusedAction = { name: string; snapshot: string };
const title = "Partner compatibility requirement with a very long unbroken marker abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const partnerRationale = "Keep the partner validation window.";
const otherRationale = "Keep the second validation window.";

function scenario() {
  const fixture = createForgeFixture();
  fixture.version = 11;
  fixture.state = { revision: 1, items: [
    { id: "decision-one", type: "Decision", title, why: partnerRationale, status: "Confirmed", keys: ["DEMO-2"], workScope: "linked", reviewed: 10, page: "55" },
    { id: "decision-two", type: "Decision", title, why: otherRationale, status: "Confirmed", keys: ["DEMO-2"], workScope: "linked", reviewed: 9, page: "55" },
  ] };
  return fixture;
}

const reload = /\b(?:refresh|reload)\b/iu;
const back = /\b(?:back|return)\b/iu;
const source = /\bExample\b/u;

async function focusedSnapshot(browser: Browser) {
  if ((await browser("eval", "document.activeElement === document.body")).trim() === "true") return "";
  return browser("snapshot", "-s", ":focus");
}

function topHeading(snapshot: string) {
  return snapshot.match(/^\s*- heading "([^"\n]+)" \[level=1\b/mu)?.[1];
}

function actionIn(snapshot: string): FocusedAction | undefined {
  const name = snapshot.match(/^- (?:button|link) "([^"]+)"/u)?.[1];
  return name ? { name, snapshot } : undefined;
}

async function assertIssueHeading(browser: Browser, name: string, description: string) {
  assert.equal(topHeading(await focusedSnapshot(browser)), name, "Expected focus on the issue heading " + description);
  await assertVisibleFocus(browser, "the issue heading " + description);
}

async function assertReviewFocus(browser: Browser, description: string) {
  const snapshot = await focusedSnapshot(browser);
  const action = actionIn(snapshot);
  assert.ok(snapshot.startsWith('- heading "') || (action && !/\[disabled\b/u.test(action.snapshot)), "Expected a heading or available action on " + description);
  await assertVisibleFocus(browser, description);
}

function sourceInPartnerEntry(browser: Browser) {
  return browser("eval", `document.activeElement.closest('article, [role=article]')?.innerText.includes(${JSON.stringify(partnerRationale)})`).then(result => result.trim() === "true");
}

async function tabTo(browser: Browser, name: RegExp, inContext?: (snapshot: string) => boolean | Promise<boolean>, attempts = 32): Promise<FocusedAction> {
  assert.ok(attempts, "Unreachable control: " + String(name));
  await browser("press", "Tab");
  const action = actionIn(await focusedSnapshot(browser));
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
  const issueHeading = topHeading(issue);
  assert.ok(issueHeading, "Expected a named issue heading");
  await assertReadableTitle(browser, title);
  const warning = await tabTo(browser, /./u, async () => (await browser("eval", warningControl(reviewed))).trim() === "true");
  await browser("press", "Enter");
  assertReviewComparison(await waitForReview(browser, title), reviewed, 11);
  await assertReadableTitle(browser, title, true);
  assert.match(await focusedSnapshot(browser), /^- heading "/u);
  await assertVisibleFocus(browser, "the review heading");
  return { issueHeading, warningName: warning.name };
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

async function leaveDuringRefresh(browser: Browser, request: ReturnType<typeof holdRequest>, issueHeading: string, checkControls = false) {
  await tabTo(browser, reload);
  if (checkControls) await assertVisibleFocus(browser, "Refresh");
  await browser("press", "Enter");
  await request.wait();
  await tabTo(browser, back);
  if (checkControls) await assertVisibleFocus(browser, "Back");
  await browser("press", "Enter");
  await assertIssueHeading(browser, issueHeading, "during refresh");
}

async function assertRetry(browser: Browser) {
  await browser("wait", "--fn", "document.querySelector('[role=alert]') && document.querySelector('button:enabled')");
  assert.match(actionIn(await focusedSnapshot(browser))?.name ?? "", /\b(?:retry|try again)\b/iu, "The failed load should focus Retry");
  await assertVisibleFocus(browser, "Retry");
}

async function loseSource(browser: Browser, url: string, fixture: ReturnType<typeof scenario>, removedId?: string) {
  const items = fixture.state.items;
  const { issueHeading } = await openReview(browser, url, 9);
  const refresh = holdRequest(fixture, "load");
  try {
    await leaveDuringRefresh(browser, refresh, issueHeading);
    await tabTo(browser, source, () => sourceInPartnerEntry(browser));
    if (removedId) fixture.state.items = items.filter(item => item.id !== removedId);
    else fixture.version = null;
    refresh.resume();
    if (removedId) {
      await browser("wait", "--fn", `document.querySelector('main')?.innerText.includes(${JSON.stringify(otherRationale)}) &&
        !document.querySelector('main').innerText.includes(${JSON.stringify(partnerRationale)})`);
    } else {
      await browser("wait", "--text", "Source unavailable");
    }
    await assertIssueHeading(browser, issueHeading, "after a source control disappears");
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
  const firstReview = await openReview(engineer, engineerUrl, 9);
  await tabTo(engineer, /\b(?:open )?Confluence\b/iu);
  await assertVisibleFocus(engineer, "Open Confluence");
  await engineer("press", "Enter");
  assert.equal((await engineer("get", "text", "#bridge-destination")).trim(), "/wiki/pages/viewpage.action?pageId=55");

  const items = fixture.state.items;
  const refresh = holdRequest(fixture, "load");
  try {
    await leaveDuringRefresh(engineer, refresh, firstReview.issueHeading, true);
    const selected = await tabTo(engineer, source, () => sourceInPartnerEntry(engineer));
    const updatedRationale = "Retain the second validation window after refresh.";
    fixture.state.items = items.map(item => item.id === "decision-two" ? { ...item, why: updatedRationale } : item);
    refresh.resume();
    await engineer("wait", "--text", updatedRationale);
    assert.equal(actionIn(await focusedSnapshot(engineer))?.name, selected.name);
    assert.ok(await sourceInPartnerEntry(engineer), "Refresh should preserve the source for the selected rationale");
    await assertVisibleFocus(engineer, "the same source in the refreshed issue");
  } finally {
    refresh.finish();
    fixture.state.items = items;
  }

  const reopened = await openReview(engineer, engineerUrl, 9);
  const returnRefresh = holdRequest(fixture, "load");
  try {
    await leaveDuringRefresh(engineer, returnRefresh, reopened.issueHeading);
    returnRefresh.resume();
    await engineer("wait", "--load", "networkidle");
    assert.equal((await engineer("eval", warningControl(9))).trim(), "true");
    assert.equal(actionIn(await focusedSnapshot(engineer))?.name, reopened.warningName);
    await assertVisibleFocus(engineer, "the originating warning");
  } finally {
    returnRefresh.finish();
  }

  await loseSource(engineer, engineerUrl, fixture);
  await loseSource(engineer, engineerUrl, fixture, "decision-one");

  const beforeFailure = await openReview(engineer, engineerUrl, 9);
  const failedRefresh = holdRequest(fixture, "load", true);
  try {
    await leaveDuringRefresh(engineer, failedRefresh, beforeFailure.issueHeading);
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
  assert.ok(topHeading(await focusedSnapshot(engineer)) === beforeFailure.issueHeading ||
    (await engineer("eval", warningControl(9))).trim() === "true", "Retry should restore a useful position in the recovered issue");
  await assertVisibleFocus(engineer, "the recovered issue");

  const product = session("review-keyboard-product");
  const { issueHeading } = await openReview(product, origin + "/?issue=DEMO-2", 10);
  await tabTo(product, /./u, snapshot => Boolean(acknowledgment(snapshot, 11)));
  const review = holdRequest(fixture, "review");
  try {
    await product("press", "Enter");
    await review.wait();
    await product("press", "Enter");
    assert.equal(review.count(), 1);
    review.resume();
    await product("wait", "--text", "Direct");
    await assertIssueHeading(product, issueHeading, "after acknowledgment");
    assert.equal(review.count(), 1);
    assert.equal(fixture.state.items.find(item => item.id === "decision-one")?.reviewed, 11);
    assert.equal(fixture.state.items.find(item => item.id === "decision-two")?.reviewed, 9);
  } finally {
    review.finish();
  }
});

async function refreshInPlace(browser: Browser, fixture: ReturnType<typeof scenario>, version: number, moveToBack = false) {
  const refresh = holdRequest(fixture, "load");
  try {
    await tabTo(browser, reload);
    await browser("press", "Enter");
    await refresh.wait();
    await assertReviewFocus(browser, "the review while Refresh is pending");
    const selected = moveToBack ? await tabTo(browser, back) : undefined;
    fixture.version = version;
    refresh.resume();
    const updated = await waitForSnapshot(browser, page => Boolean(acknowledgment(page, version)), "Expected the open review to show the refreshed version");
    assertReviewComparison(updated, 10, version);
    if (selected) assert.equal(actionIn(await focusedSnapshot(browser))?.name, selected.name, "Refresh should preserve focus on Back");
    await assertReviewFocus(browser, "the settled review");
  } finally {
    refresh.finish();
  }
}

test("keyboard focus stays usable through an in-place refresh and a rejected acknowledgment", { timeout: 90_000 }, async t => {
  const fixture = scenario();
  const { origin, session } = await openApp(t, fixture);
  const product = session("review-keyboard-recovery");
  await openReview(product, origin + "/?issue=DEMO-2", 10);

  await refreshInPlace(product, fixture, 12);
  await refreshInPlace(product, fixture, 13, true);

  const stale = holdRequest(fixture, "review");
  try {
    await tabTo(product, /./u, snapshot => Boolean(acknowledgment(snapshot, 13)));
    await product("press", "Enter");
    await stale.wait();
    await assertReviewFocus(product, "the review while acknowledgment is pending");
    await product("press", "Enter");
    fixture.version = 14;
    stale.resume();
    const rejected = await waitForSnapshot(product, page => /- alert\b/u.test(page), "Expected the stale acknowledgment to be rejected");
    assertReviewComparison(rejected, 10, 13);
    assert.match(await product("find", "role", "alert", "text"), /refresh|reload/iu);
    await assertReviewFocus(product, "the review after a stale acknowledgment");
    assert.equal(stale.count(), 1);
    assert.equal(fixture.state.items.find(item => item.id === "decision-one")?.reviewed, 10);
  } finally {
    stale.finish();
  }
  await tabTo(product, back);
  await product("press", "Enter");
  assert.equal((await product("eval", warningControl(10, 13))).trim(), "true");
  await assertVisibleFocus(product, "the originating warning after Back");
});
