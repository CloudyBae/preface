const { mkdtempDisposableSync, readFileSync }: typeof import("node:fs") = require("node:fs");
const { tmpdir }: typeof import("node:os") = require("node:os");
const { join }: typeof import("node:path") = require("node:path");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { acknowledgment, assertReviewComparison, waitForReview, regionActions, openApp }: import("./support.cts").Tools = require("./support.cts");

type Browser = ReturnType<Awaited<ReturnType<typeof openApp>>["session"]>;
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

async function checkFocusIndicator(browser: Browser) {
  using images = mkdtempDisposableSync(join(tmpdir(), "preface-focus-"));
  const capture = async (name: string) => {
    const file = join(images.path, name + ".png");
    await browser("screenshot", file);
    return readFileSync(file);
  };
  const focused = await capture("returned");
  await browser("eval", "document.activeElement.blur()");
  assert.ok(!focused.equals(await capture("unfocused")), "The returned focus must be visible at 320px");
}

async function assertVisibleFocus(browser: Browser) {
  assert.equal((await browser("eval", `(() => {
    const target = document.activeElement;
    if (!target.matches(':focus-visible') || !target.checkVisibility({opacityProperty: true, visibilityProperty: true})) return false;
    const rect = target.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= innerHeight || rect.right <= 0 || rect.left >= innerWidth) return false;
    const focused = getComputedStyle(target);
    const clone = target.cloneNode(false);
    target.parentElement.append(clone);
    const unfocused = getComputedStyle(clone);
    const outline = focused.outlineStyle !== 'none' && parseFloat(focused.outlineWidth) > 0 && !focused.outlineColor.endsWith(', 0)');
    const changed = [...(outline ? ['outlineStyle', 'outlineWidth', 'outlineColor'] : []), 'boxShadow', 'borderTopStyle', 'borderTopWidth', 'borderTopColor', 'backgroundColor', 'color', 'textDecorationLine']
      .some(property => focused[property] !== unfocused[property]);
    clone.remove();
    return changed;
  })()`)).trim(), "true");
}

async function tabTo(browser: Browser, name: RegExp | string, remaining = 1, attempts = 24): Promise<void> {
  assert.ok(attempts, "Unreachable control: " + String(name));
  await browser("press", "Tab");
  const labels: string[] = JSON.parse(await browser("eval", "[document.activeElement.getAttribute('aria-label') || '', document.activeElement.textContent || '']"));
  const matched = labels.some(label => typeof name === "string" ? name === label.trim() : name.test(label.trim()));
  if (matched && remaining === 1) return;
  return tabTo(browser, name, matched ? remaining - 1 : remaining, attempts - 1);
}

async function assertNoOverflow(browser: Browser) {
  assert.equal((await browser("eval", `document.documentElement.clientWidth === 320 && document.documentElement.scrollWidth <= 320 &&
    [...document.querySelectorAll('main, main *')].every(node => node.scrollWidth <= node.clientWidth + 1 || getComputedStyle(node).overflowX === 'visible')`)).trim(), "true");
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

async function tabToWarning(browser: Browser, reviewed: number, attempts = 32): Promise<void> {
  assert.ok(attempts, "Could not reach the warning for reviewed version " + reviewed);
  await browser("press", "Tab");
  const match = await browser("eval", warningControl(reviewed));
  if (match.trim() === "true") return;
  return tabToWarning(browser, reviewed, attempts - 1);
}

async function openReview(browser: Browser, url: string, position: number) {
  await browser("set", "viewport", "320", "700");
  await browser("open", url);
  await browser("wait", "--text", title);
  const issue = await browser("snapshot");
  assert.match(issue, /\bDirect\b/);
  assert.doesNotMatch(issue, /button "Active sprints"/);
  await assertNoOverflow(browser);
  assert.ok(regionActions(issue, title).some(action => !action.disabled));
  await tabToWarning(browser, position === 2 ? 9 : 10);
  await browser("press", "Enter");
  const review = await waitForReview(browser, title);
  assertReviewComparison(review, position === 2 ? 9 : 10, 11);
  await assertNoOverflow(browser);
  assert.equal((await browser("eval", "document.activeElement.matches('h1, h2, h3, [role=heading]') && document.activeElement.matches(':focus-visible')")).trim(), "true");
  await assertVisibleFocus(browser);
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

test("keyboard users can review a narrow issue panel and return to the originating warning", { timeout: 120_000 }, async t => {
  const fixture = scenario();
  const { origin, session } = await openApp(t, fixture);
  const engineer = session("review-keyboard-engineer");
  await openReview(engineer, origin + "/?engineer", 2);
  const refresh = holdRequest(fixture, "load");
  try {
    await tabTo(engineer, /\b(?:refresh|reload)\b/i);
    await engineer("press", "Enter");
    await refresh.wait();
    await tabTo(engineer, /\b(?:back|return)\b/i);
    await engineer("press", "Enter");
    await engineer("wait", "--text", "Direct");
    assert.equal((await engineer("eval", "document.activeElement.matches('h1, h2, h3, [role=heading]') && document.activeElement.matches(':focus-visible')")).trim(), "true");
    await assertVisibleFocus(engineer);
    await engineer("press", "Tab");
    const reached = JSON.parse(await engineer("eval", "document.activeElement.textContent.trim()"));
    assert.equal((await engineer("eval", "document.activeElement.matches('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)')")).trim(), "true");
    assert.notEqual((await engineer("eval", "document.activeElement.matches('h1, h2, h3, [role=heading]')")).trim(), "true");
    refresh.resume();
    await engineer("wait", "--load", "networkidle");
    assert.equal(JSON.parse(await engineer("eval", "document.activeElement.textContent.trim()")), reached);
  } finally {
    refresh.finish();
  }
  await openReview(engineer, origin + "/?engineer", 2);
  const returnRefresh = holdRequest(fixture, "load");
  try {
    await tabTo(engineer, /\b(?:refresh|reload)\b/i);
    await engineer("press", "Enter");
    await returnRefresh.wait();
    await tabTo(engineer, /\b(?:back|return)\b/i);
    await engineer("press", "Enter");
    await engineer("wait", "--fn", "document.activeElement.matches('h1, h2, h3, [role=heading]') && document.activeElement.matches(':focus-visible')");
    await assertVisibleFocus(engineer);
    returnRefresh.resume();
    await engineer("wait", "--load", "networkidle");
  } finally {
    returnRefresh.finish();
  }
  assert.equal((await engineer("eval", warningControl(9))).trim(), "true");
  await assertVisibleFocus(engineer);
  await checkFocusIndicator(engineer);
  await openReview(engineer, origin + "/?engineer", 2);
  const failedRefresh = holdRequest(fixture, "load", true);
  try {
    await tabTo(engineer, /\b(?:refresh|reload)\b/i);
    await engineer("press", "Enter");
    await failedRefresh.wait();
    await tabTo(engineer, /\b(?:back|return)\b/i);
    await engineer("press", "Enter");
    failedRefresh.resume();
    await engineer("wait", "--fn", "document.querySelector('[role=alert]') && document.querySelector('button:enabled')");
    assert.equal((await engineer("eval", "document.activeElement.matches('button:enabled') && /retry|try again/iu.test(document.activeElement.innerText)")).trim(), "true");
    await assertVisibleFocus(engineer);
  } finally {
    failedRefresh.finish();
  }
  const product = session("review-keyboard-product");
  await openReview(product, origin + "/?issue=DEMO-2", 1);
  const confirm = acknowledgment(await product("snapshot"), 11);
  assert.ok(confirm);
  await tabTo(product, (await product("get", "text", confirm)).trim());
  const review = holdRequest(fixture, "review");
  try {
    await product("press", "Enter");
    await review.wait();
    await product("press", "Enter");
    assert.equal(review.count(), 1);
    review.resume();
    await product("wait", "--fn", "document.activeElement.matches('h1, [role=heading][aria-level=\"1\"]')");
    assert.equal((await product("eval", "document.activeElement.matches(':focus-visible')")).trim(), "true");
    await assertVisibleFocus(product);
    assert.equal(review.count(), 1);
    assert.equal(fixture.state.items.find(item => item.id === "decision-one")?.reviewed, 11);
    assert.equal(fixture.state.items.find(item => item.id === "decision-two")?.reviewed, 9);
  } finally {
    review.finish();
  }
});
