const { mkdtempDisposableSync, readFileSync }: typeof import("node:fs") = require("node:fs");
const { tmpdir }: typeof import("node:os") = require("node:os");
const { join }: typeof import("node:path") = require("node:path");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");

type Browser = ReturnType<Awaited<ReturnType<import("./support.cts").Tools["openApp"]>>["session"]>;

function markSample(target: Element, padding: number) {
  const rect = target.getBoundingClientRect();
  const left = Math.max(0, Math.floor(rect.left - padding));
  const top = Math.max(0, Math.floor(rect.top - padding));
  const right = Math.min(innerWidth, Math.ceil(rect.right + padding));
  const bottom = Math.min(innerHeight, Math.ceil(rect.bottom + padding));
  if (rect.right <= 0 || rect.bottom <= 0 || rect.left >= innerWidth || rect.top >= innerHeight) return false;
  const crop = document.createElement("div");
  crop.id = "preface-visibility-sample";
  crop.style.cssText = `position:fixed; left:${left}px; top:${top}px; width:${right - left}px; height:${bottom - top}px; pointer-events:none`;
  crop.setAttribute("aria-hidden", "true");
  document.body.append(crop);
  return true;
}

async function readSample(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = new OffscreenCanvas(image.naturalWidth, image.naturalHeight);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Cannot read the review screenshot");
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

async function compareSamples(browser: Browser, change: () => Promise<unknown>, compare: (before: ImageData, after: ImageData) => boolean) {
  using images = mkdtempDisposableSync(join(tmpdir(), "preface-visibility-"));
  const capture = async (name: string) => {
    const file = join(images.path, name + ".png");
    await browser("screenshot", "#preface-visibility-sample", file);
    return "data:image/png;base64," + readFileSync(file).toString("base64");
  };
  const before = await capture("before");
  await change();
  const after = await capture("after");
  if (before === after) return false;
  const result = await browser("eval", `(async () => {
    const read = ${readSample.toString()};
    const [before, after] = await Promise.all([read(${JSON.stringify(before)}), read(${JSON.stringify(after)})]);
    return before.width === after.width && before.height === after.height && (${compare.toString()})(before, after);
  })()`);
  return result.trim() === "true";
}

function showsFocusedTarget(before: ImageData, after: ImageData) {
  const { width, height } = before;
  const channels = [0, 1, 2];
  const at = (column: number, row: number) => (row * width + column) * 4;
  const delta = (offset: number) => channels.map(channel => after.data[offset + channel] - before.data[offset + channel]);
  const edges = new Map<string, { shift: number[]; count: number }>();
  function sampleEdge(offset: number) {
    const shift = delta(offset);
    const key = shift.join(",");
    const existing = edges.get(key);
    if (existing) existing.count += 1;
    else edges.set(key, { shift, count: 1 });
  }
  for (let column = 0; column < width; column += 1) {
    sampleEdge(at(column, 0));
    sampleEdge(at(column, height - 1));
  }
  for (let row = 0; row < height; row += 1) {
    sampleEdge(at(0, row));
    sampleEdge(at(width - 1, row));
  }
  const common = [...edges.values()].toSorted((left, right) => right.count - left.count)[0];
  const backdrop = common.count >= width + height ? common.shift : [0, 0, 0];
  const dominant = channels.reduce((largest, channel) => Math.abs(backdrop[channel]) > Math.abs(backdrop[largest]) ? channel : largest);

  let visiblePixels = 0;
  for (let offset = 0; offset < before.data.length; offset += 4) {
    const change = delta(offset);
    const blend = backdrop[dominant] ? Math.max(0, Math.min(1, change[dominant] / backdrop[dominant])) : 0;
    if (change.some((value, channel) => Math.abs(value - blend * backdrop[channel]) > 8)) visiblePixels += 1;
    if (visiblePixels >= 8) return true;
  }
  return false;
}

async function assertVisibleFocus(browser: Browser, description: string) {
  try {
    assert.equal((await browser("eval", `(() => {
      const target = document.activeElement;
      if (!target.matches(':focus-visible') || !target.checkVisibility({opacityProperty:true, visibilityProperty:true})) return false;
      window.prefaceFocusTarget = target;
      return (${markSample.toString()})(target, 16);
    })()`)).trim(), "true", "Expected visible keyboard focus on " + description);
    assert.ok(await compareSamples(browser, () => browser("eval", "window.prefaceFocusTarget.blur()"), showsFocusedTarget),
      "Focus indicator does not distinguish " + description + " from its surroundings");
  } finally {
    await browser("eval", `document.getElementById('preface-visibility-sample')?.remove();
      window.prefaceFocusTarget?.focus({ preventScroll: true }); delete window.prefaceFocusTarget`);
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

function showsAllTitleLines(before: ImageData, after: ImageData) {
  const sample = document.getElementById("preface-visibility-sample");
  if (!sample) return false;
  const bounds = sample.getBoundingClientRect();
  const xScale = before.width / bounds.width;
  const yScale = before.height / bounds.height;
  const lines = [...document.querySelectorAll("[data-preface-title-glyphs]")].flatMap(span => {
    const range = document.createRange();
    range.selectNodeContents(span);
    return [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0);
  });
  return lines.length > 0 && lines.every(line => {
    const left = Math.max(0, Math.floor((line.left - bounds.left) * xScale));
    const right = Math.min(before.width, Math.ceil((line.right - bounds.left) * xScale));
    const top = Math.max(0, Math.floor((line.top - bounds.top) * yScale));
    const bottom = Math.min(before.height, Math.ceil((line.bottom - bounds.top) * yScale));
    let visiblePixels = 0;
    for (let row = top; row < bottom; row += 1) {
      for (let column = left; column < right; column += 1) {
        const offset = (row * before.width + column) * 4;
        if ([0, 1, 2].some(channel => Math.abs(before.data[offset + channel] - after.data[offset + channel]) > 8)) visiblePixels += 1;
        if (visiblePixels >= 8) return true;
      }
    }
    return false;
  });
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
    assert.ok(await compareSamples(browser, () => browser("eval", `
      document.querySelectorAll('[data-preface-title-glyphs]').forEach(span => span.style.setProperty('visibility', 'hidden', 'important'))
    `), showsAllTitleLines), "Expected visible glyphs on every wrapped title line");
  } finally {
    await browser("eval", `document.getElementById('preface-visibility-sample')?.remove();
      document.querySelectorAll('[data-preface-title-glyphs]').forEach(span => span.replaceWith(...span.childNodes))`);
  }
}

export type Tools = { assertVisibleFocus: typeof assertVisibleFocus; assertReadableTitle: typeof assertReadableTitle };
module.exports = { assertVisibleFocus, assertReadableTitle };
