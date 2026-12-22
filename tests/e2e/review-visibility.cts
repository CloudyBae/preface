const { mkdtempDisposableSync, readFileSync }: typeof import("node:fs") = require("node:fs");
const { tmpdir }: typeof import("node:os") = require("node:os");
const { join }: typeof import("node:path") = require("node:path");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");

type Browser = ReturnType<Awaited<ReturnType<import("./support.cts").Tools["openApp"]>>["session"]>;

function markSample(target: Element, padding: number) {
  const rect = target.getBoundingClientRect();
  const left = Math.max(0, rect.left - padding);
  const top = Math.max(0, rect.top - padding);
  const right = Math.min(innerWidth, rect.right + padding);
  const bottom = Math.min(innerHeight, rect.bottom + padding);
  if (right <= left || bottom <= top) return false;
  const crop = document.createElement("div");
  crop.id = "preface-visibility-sample";
  crop.style.cssText = `position:fixed; left:${left}px; top:${top}px; width:${right - left}px; height:${bottom - top}px; pointer-events:none`;
  crop.setAttribute("aria-hidden", "true");
  document.body.append(crop);
  return true;
}

async function sampleChanged(browser: Browser, change: () => Promise<unknown>) {
  using images = mkdtempDisposableSync(join(tmpdir(), "preface-visibility-"));
  const capture = async (name: string) => {
    const file = join(images.path, name + ".png");
    await browser("screenshot", "#preface-visibility-sample", file);
    return readFileSync(file);
  };
  const before = await capture("before");
  await change();
  return !before.equals(await capture("after"));
}

function moveFocusOutsideSample() {
  const target = document.activeElement;
  if (!(target instanceof HTMLElement) || !target.parentElement) return false;
  const probe = document.createElement(target.localName);
  probe.id = "preface-other-focus";
  probe.tabIndex = -1;
  probe.style.cssText = "position:fixed; left:-10000px; top:0";
  target.parentElement.append(probe);
  const ignoreProbe = (event: FocusEvent) => {
    if (event.target === probe) event.stopPropagation();
  };
  document.addEventListener("focusin", ignoreProbe, true);
  try {
    probe.focus({ preventScroll: true });
    return probe.matches(":focus-visible");
  } finally {
    document.removeEventListener("focusin", ignoreProbe, true);
  }
}

async function assertVisibleFocus(browser: Browser, description: string) {
  try {
    assert.equal((await browser("eval", `(() => {
      const target = document.activeElement;
      if (!target.matches(':focus-visible') || !target.checkVisibility({opacityProperty:true, visibilityProperty:true})) return false;
      window.prefaceFocusTarget = target;
      return (${markSample.toString()})(target, 12);
    })()`)).trim(), "true", "Expected visible keyboard focus on " + description);
    assert.ok(await sampleChanged(browser, async () => {
      assert.equal((await browser("eval", `(${moveFocusOutsideSample.toString()})()`)).trim(), "true");
    }), "Focus indicator is invisible on " + description);
  } finally {
    await browser("eval", `document.getElementById('preface-visibility-sample')?.remove();
      window.prefaceFocusTarget?.focus({ preventScroll: true }); delete window.prefaceFocusTarget;
      document.getElementById('preface-other-focus')?.remove()`);
  }
}

function readableTitles(label: string) {
  const main = document.querySelector("main");
  if (!main || document.documentElement.clientWidth !== 320 || document.documentElement.scrollWidth > 320) return [];
  const elements = [...main.querySelectorAll("*")];
  const titles = elements.filter(node => node.textContent?.includes(label) &&
    ![...node.children].some(child => child.textContent?.includes(label)));
  if (![main, ...elements].every(node => node.scrollWidth <= node.clientWidth + 1 || getComputedStyle(node).overflowX === "visible")) return [];

  const complete = titles.every(node => {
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
  return complete ? titles : [];
}

function wrapTitleGlyphs(title: Element) {
  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
  const textNodes: ChildNode[] = [];
  while (walker.nextNode()) {
    if (walker.currentNode instanceof Text && walker.currentNode.data.trim()) textNodes.push(walker.currentNode);
  }
  for (const node of textNodes) {
    const span = document.createElement("span");
    span.dataset.prefaceTitleGlyphs = "";
    node.replaceWith(span);
    span.append(node);
  }
}

async function assertReadableTitle(browser: Browser, label: string, checkGlyphs = false) {
  const targets = `(${readableTitles.toString()})(${JSON.stringify(label)})`;
  assert.equal((await browser("eval", `${targets}.length > 0`)).trim(), "true", "Expected the full title to fit the narrow panel");
  if (!checkGlyphs) return;

  try {
    assert.equal((await browser("eval", `(() => {
      const title = ${targets}[0];
      (${wrapTitleGlyphs.toString()})(title);
      return (${markSample.toString()})(title, 0);
    })()`)).trim(), "true", "Expected the review title to be in view");
    assert.ok(await sampleChanged(browser, () => browser("eval", `
      document.querySelectorAll('[data-preface-title-glyphs]').forEach(span => span.style.setProperty('visibility', 'hidden', 'important'))
    `)), "The review title glyphs are invisible");
  } finally {
    await browser("eval", `document.getElementById('preface-visibility-sample')?.remove();
      document.querySelectorAll('[data-preface-title-glyphs]').forEach(span => span.replaceWith(...span.childNodes))`);
  }
}

export type Tools = { assertVisibleFocus: typeof assertVisibleFocus; assertReadableTitle: typeof assertReadableTitle };
module.exports = { assertVisibleFocus, assertReadableTitle };
