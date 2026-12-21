const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp, backgroundOnly }: import("./support.cts").Tools = require("./support.cts");

test("editing an epic commitment updates its children and leaves project background on unrelated work", { timeout: 90000 }, async (t) => {
  const fixture = createForgeFixture();
  const title = "Partner validation window";
  const direct = "Retain the partner's external identifier.";
  const previous = "Allow two weeks for partner validation.";
  const updated = "Allow three weeks for partner validation.";
  const background = "The team supports the customer migration.";
  fixture.state = { revision: 0, items: [
    { id: "direct", type: "Requirement", title: "External IDs", why: direct, status: "Confirmed", keys: ["DEMO-2"], workScope: "linked", page: "" },
    { id: "objective", type: "Objective", title: "Migration objective", why: background, status: "Confirmed", keys: [], workScope: "project", page: "" },
    { id: "commitment", type: "Commitment", title, why: previous, status: "Confirmed", keys: ["DEMO-1"], workScope: "linked", page: "" },
  ] };
  async function checkReasons(reason: string) {
    const project = ["Migration objective", background, "Project"];
    await Promise.all(["DEMO-2", "DEMO-3", "DEMO-5"].map(async (key) => {
      const result = await fixture.call({}, { id: key }, "engineer");
      const visible = result.items.map((item) => [item.title, item.why, item.origin]);
      const expected = key === "DEMO-5" ? [project] : [project, [title, reason, "From DEMO-1"]];
      if (key === "DEMO-2") expected.push(["External IDs", direct, "Direct"]);
      assert.deepEqual(new Set(visible), new Set(expected), key);
    }));
  }
  await checkReasons(previous);
  assert.equal((await fixture.call({
    action: "save", id: "commitment", revision: 0,
    item: { type: "Commitment", title, why: updated, status: "Confirmed", keys: "DEMO-1" },
  })).saved, true);
  const { session, origin } = await openApp(t, fixture);

  await checkReasons(updated);

  await Promise.all(["DEMO-2", "DEMO-3"].map(async (key) => {
    const engineer = session("engineer-" + key);
    await engineer("open", origin + "/?engineer&issue=" + key);
    await engineer("wait", "--text", updated);
    const panel = await engineer("snapshot");
    assert.match(panel, /Partner validation window/);
    assert.ok(!panel.includes(previous));
    assert.equal(panel.includes(direct), key === "DEMO-2", key);
    assert.equal(panel.includes("External IDs"), key === "DEMO-2", key);
    assert.match(panel, /From DEMO-1/);
    assert.doesNotMatch(panel, backgroundOnly);
  }));
  const unrelated = session("engineer-DEMO-5");
  await unrelated("open", origin + "/?engineer&issue=DEMO-5");
  await unrelated("wait", "--text", background);
  const panel = await unrelated("snapshot");
  assert.match(panel, /Migration objective/);
  assert.match(panel, backgroundOnly);
  assert.ok((await unrelated("find", "role", "status", "text", "--name", "Project background only", "--exact")).trim());
  assert.ok(!panel.includes(direct));
  assert.doesNotMatch(panel, /External IDs|Partner validation window|Allow three weeks for partner validation/);
});

function ticketText(title: string) {
  const visible: Node[] = [];
  const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (nodes.nextNode()) {
    const parent = nodes.currentNode.parentElement;
    if (!parent?.checkVisibility({ visibilityProperty: true }) || parent.closest('a, button, nav, [role="link"], [role="button"]')) continue;
    visible.push(nodes.currentNode);
  }
  const heading = visible.find(node => node.parentElement?.closest('h1,h2,h3,h4,h5,h6,[role="heading"]')?.textContent?.includes(title));
  const label = heading ?? visible.find(node => node.textContent?.includes(title));
  const entry = label?.parentElement?.closest('article, li, section, [role="article"], [role="listitem"], [role="group"], [role="region"]');
  const text = (within: Element) => visible.filter(node => within.contains(node)).map(node => node.textContent).join(" ").replace(/\s+/g, " ");
  return { panel: text(document.body), entry: entry ? text(entry) : "" };
}

async function ticketEntry(browser: (...args: string[]) => Promise<string>, title: string) {
  const script = "(" + ticketText.toString() + ")(" + JSON.stringify(title) + ")";
  const { panel, entry }: { panel: string; entry: string } = JSON.parse(await browser("eval", script));
  assert.equal(panel.split(title).length - 1, 1);
  assert.ok(entry.includes(title));
  return entry;
}

test("a link to both the child and its epic appears once as Direct", async (t) => {
  const fixture = createForgeFixture();
  const item = {
    type: "Commitment", title: "Validate the partner release", why: "Keep the two-week partner test.",
    status: "Confirmed", workScope: "linked", keys: "DEMO-1, DEMO-2",
  };
  assert.equal((await fixture.call({ action: "save", revision: 0, item })).saved, true);
  const response = await fixture.call({}, { id: "23" }, "engineer");
  assert.deepEqual(response.items.map((entry) => [entry.title, entry.origin]), [[item.title, "Direct"]]);

  const { origin, session } = await openApp(t, fixture);
  const engineer = session("engineer");
  await engineer("open", origin + "/?engineer");
  await engineer("wait", "--text", item.why);
  const entry = await ticketEntry(engineer, item.title);
  assert.ok(entry.includes(item.why));
  assert.deepEqual(entry.match(/\b(?:Direct|Project|From DEMO-\d+)\b/g), ["Direct"]);
});

function requirement(key: string, title: string) {
  return { id: key, type: "Requirement", title, why: "Release condition for " + key,
    status: "Confirmed", keys: [key], workScope: "linked" };
}

test("refresh follows a new immediate parent and excludes the grandparent", async (t) => {
  let parent = "DEMO-2";
  const fixture = createForgeFixture({ requestJira(path, options, fallback) {
    if (!path.includes("/issue/DEMO-4?")) return fallback(path, options);
    return { ok: true, json: () => ({
      key: "DEMO-4", fields: { project: { id: "12" }, summary: "Follow-up", parent: { key: parent } },
    }) };
  } });
  fixture.state = { revision: 1, items: [
    requirement("DEMO-1", "Grandparent policy"),
    requirement("DEMO-2", "Original validation"),
    requirement("DEMO-3", "Revised rollout"),
  ] };
  const { origin, session } = await openApp(t, fixture);
  const engineer = session("engineer");
  async function checkPanel(expected: string, excluded: RegExp) {
    await engineer("wait", "--text", expected);
    const panel = await engineer("get", "text", "body");
    const entry = await ticketEntry(engineer, expected);
    assert.ok(entry.includes("Release condition for " + parent));
    assert.deepEqual(entry.match(/\b(?:Direct|Project|From DEMO-\d+)\b/g), ["From " + parent]);
    assert.doesNotMatch(panel, /Grandparent policy|DEMO-1\b/);
    assert.doesNotMatch(panel, excluded);
    const result = await fixture.call({}, { id: "DEMO-4" }, "engineer");
    assert.deepEqual(result.items.map(item => [item.title, item.why, item.origin]), [[expected, "Release condition for " + parent, "From " + parent]]);
  }
  await engineer("open", origin + "/?engineer&issue=DEMO-4");
  await checkPanel("Original validation", /Revised rollout|DEMO-3\b/);
  parent = "DEMO-3";
  await engineer("find", "role", "button", "click", "--name", "Refresh", "--exact");
  await checkPanel("Revised rollout", /Original validation|DEMO-2\b/);
});
