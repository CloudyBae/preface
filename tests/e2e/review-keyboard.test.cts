const { mkdtempDisposableSync, readFileSync }: typeof import("node:fs") = require("node:fs");
const { tmpdir }: typeof import("node:os") = require("node:os");
const { join }: typeof import("node:path") = require("node:path");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { acknowledgment, assertReviewComparison, waitForReview, regionActions, openApp }: import("./support.cts").Tools = require("./support.cts");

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

async function assertVisibleFocus(browser: Browser, description: string) {
  assert.equal((await browser("eval", `(() => {
    const target = document.activeElement;
    if (!target.matches(':focus-visible') || !target.checkVisibility({opacityProperty: true, visibilityProperty: true})) return false;
    const rect = target.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= innerHeight || rect.right <= 0 || rect.left >= innerWidth) return false;
    window.prefaceFocusTarget = target;
    return true;
  })()`)).trim(), "true", "Expected visible keyboard focus on " + description);

  using images = mkdtempDisposableSync(join(tmpdir(), "preface-focus-"));
  const capture = async (name: string) => {
    const file = join(images.path, name + ".png");
    await browser("screenshot", file);
    return readFileSync(file);
  };
  try {
    const focused = await capture("focused");
    await browser("eval", "window.prefaceFocusTarget.blur()");
    assert.ok(!focused.equals(await capture("blurred")), "Focus indicator is invisible on " + description);
  } finally {
    await browser("eval", "window.prefaceFocusTarget.focus({ preventScroll: true }); delete window.prefaceFocusTarget");
  }
}

async function focusedAction(browser: Browser): Promise<FocusedAction | undefined> {
  if ((await browser("eval", "document.activeElement === document.body")).trim() === "true") return undefined;
  const snapshot = await browser("snapshot", "-s", ":focus");
  const name = snapshot.match(/^- (?:button|link) "([^"]+)"/u)?.[1];
  return name ? { name, snapshot } : undefined;
}

async function tabTo(browser: Browser, name: RegExp, inContext?: (snapshot: string) => boolean | Promise<boolean>, attempts = 32): Promise<FocusedAction> {
  assert.ok(attempts, "Unreachable control: " + String(name));
  await browser("press", "Tab");
  const action = await focusedAction(browser);
  if (action && name.test(action.name) && (!inContext || await inContext(action.snapshot))) return action;
  return tabTo(browser, name, inContext, attempts - 1);
}

function readableTitle(label: string) {
  const main = document.querySelector("main");
  if (!main || document.documentElement.clientWidth !== 320 || document.documentElement.scrollWidth > 320) return false;
  const elements = [...main.querySelectorAll("*")];
  const titles = elements.filter(node => node.textContent?.includes(label) &&
    ![...node.children].some(child => child.textContent?.includes(label)));
  if (![main, ...elements].every(node => node.scrollWidth <= node.clientWidth + 1 || getComputedStyle(node).overflowX === "visible")) return false;

  return titles.length > 0 && titles.every(node => {
    if (!node.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const range = document.createRange();
    range.selectNodeContents(node);
    const lines = [...range.getClientRects()];
    if (!lines.length || lines.some(line => line.left < -1 || line.right > innerWidth + 1)) return false;

    for (let container: Element | null = node; container && container !== document.body; container = container.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(container);
      const bounds = container.getBoundingClientRect();
      if (overflowX !== "visible" && lines.some(line => line.left < bounds.left - 1 || line.right > bounds.right + 1)) return false;
      if (overflowY !== "visible" && lines.some(line => line.top < bounds.top - 1 || line.bottom > bounds.bottom + 1)) return false;
    }
    return true;
  });
}

async function assertReadableTitle(browser: Browser) {
  assert.equal((await browser("eval", `(${readableTitle.toString()})(${JSON.stringify(title)})`)).trim(), "true", "Expected the full title to fit the narrow panel");
}

function warningControl(reviewed: number) {
  return `(() => {
    const target = document.activeElement;
    const warning = target.closest('section[aria-label], section[aria-labelledby], [role=region]');
    const versions = warning?.innerText.match(/\\b(?:v|version\\s+)\\d+\\b/giu)?.map(text => Number(text.match(/\\d+/)[0]));
    return Boolean(target.matches('button:enabled, [role=button]:not([aria-disabled=true])') &&
      versions?.includes(${reviewed}) && versions.includes(11));
  })()`;
}

async function openReview(browser: Browser, url: string, reviewed: number) {
  await browser("set", "viewport", "320", "700");
  await browser("open", url);
  await browser("wait", "--text", title);
  const issue = await browser("snapshot");
  assert.match(issue, /\bDirect\b/);
  assert.doesNotMatch(issue, /button "Active sprints"/);
  await assertReadableTitle(browser);
  assert.ok(regionActions(issue, title).some(action => !action.disabled));
  const warning = await tabTo(browser, /./u, async () => (await browser("eval", warningControl(reviewed))).trim() === "true");
  await browser("press", "Enter");
  assertReviewComparison(await waitForReview(browser, title), reviewed, 11);
  await assertReadableTitle(browser);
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

  await openReview(engineer, engineerUrl, 9);
  const removedSource = holdRequest(fixture, "load");
  try {
    await leaveDuringRefresh(engineer, removedSource);
    await tabTo(engineer, source);
    await engineer("eval", "window.prefaceSource = document.activeElement; true");
    fixture.version = null;
    removedSource.resume();
    await engineer("wait", "--text", "Source unavailable");
    assert.equal((await engineer("eval", "window.prefaceSource.isConnected")).trim(), "false");
    assert.equal((await engineer("eval", focusedHeading)).trim(), "true", "Focus should recover when its source control disappears");
    await assertVisibleFocus(engineer, "the issue heading after source access changes");
  } finally {
    removedSource.finish();
    fixture.version = 11;
  }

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
  assert.ok(acknowledgment(await product("snapshot"), 11));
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
