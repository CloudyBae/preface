const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture, matchesAssociation }: import("../../../tests/support/forge.cts").Tools = require("../../../tests/support/forge.cts");

async function inSequence<T>(cases: readonly T[], check: (value: T) => Promise<void>) {
  await cases.reduce((previous, value) => previous.then(() => check(value)), Promise.resolve());
}

const response = (data: unknown) => ({ ok: true, json: () => data });

function draft(title: string, extras = {}) {
  return { title, type: "Objective", why: "Allow customer validation", status: "Confirmed", ...extras };
}

async function save(fixture: ReturnType<typeof createForgeFixture>, title: string, extras = {}) {
  const result = await fixture.call({ action: "save", revision: (await fixture.call()).revision, item: draft(title, extras) });
  assert.equal(result.saved, true);
}

test("Jira-only project creates, edits, reloads and removes every context type", async () => {
  const fixture = createForgeFixture();
  fixture.version = null;
  assert.deepEqual((await fixture.call()).items, []);
  await inSequence(["Objective", "Commitment", "Requirement", "Decision", "Reference"], async (type) => {
    const extras = type === "Reference" ? { type, url: "https://example.org/plan" } : { type };
    await save(fixture, type, extras);
    const entry = (await fixture.call()).items.find(row => row.title === type);
    assert.ok(entry);
    assert.equal(entry.type, type);
    if (type === "Reference") assert.equal(entry.url, extras.url);
    const item = draft(type + " revised", type === "Reference" ? { type, url: "https://example.org/launch" } : extras);
    assert.equal((await fixture.call({ action: "save", id: entry.id, revision: (await fixture.call()).revision, item })).saved, true);
    const updated = (await fixture.call()).items.find(row => row.id === entry.id);
    assert.ok(updated);
    assert.equal(updated.title, item.title);
    assert.equal(updated.type, type);
    if (type === "Reference") assert.equal(updated.url, "https://example.org/launch");
    assert.equal((await fixture.call({ action: "remove", id: entry.id, revision: (await fixture.call()).revision })).saved, true);
    assert.deepEqual((await fixture.call()).items, []);
  });
});

function projectFixture() {
  const parents = new Map<string, string>([["DEMO-1", ""], ["DEMO-2", "DEMO-1"], ["DEMO-3", "DEMO-1"], ["DEMO-4", "DEMO-3"], ["DEMO-5", ""], ["OTHER-1", ""]]);
  const hidden = new Set<string>();
  const sprint = { mode: "normal" };
  function ticket(key: string) {
    const parent = parents.get(key);
    return { key, fields: { project: { id: key.startsWith("OTHER") ? "13" : "12" }, summary: key, status: { name: "Open" }, parent: parent ? { key: parent } : null } };
  }
  const fixture = createForgeFixture({ requestJira(path, options, fallback) {
    if (path.includes("/search/jql")) {
      const { jql } = JSON.parse(options.body);
      if (/\bopenSprints\b/i.test(jql)) {
        if (sprint.mode === "denied") return { ok: false, status: 403 };
        if (sprint.mode === "invalid") return response({ issues: [], isLast: "false" });
        if (sprint.mode === "bad row") return response({ issues: [{ fields: {} }], isLast: true });
        if (sprint.mode === "bad key") return response({ issues: [ticket("DEMO-2"), ticket("DEMO-3?bad")] });
        if (sprint.mode === "blank summary") return response({ issues: [{ key: "DEMO-2", fields: { ...ticket("DEMO-2").fields, summary: " " } }] });
        if (sprint.mode === "bad parent") return response({ issues: [{ key: "DEMO-2", fields: { ...ticket("DEMO-2").fields, parent: {} } }] });
        if (sprint.mode === "no status") return response({ issues: [{ key: "DEMO-2", fields: { summary: "Validate" } }] });
        if (sprint.mode === "duplicate") return response({ issues: [ticket("DEMO-2"), ticket("DEMO-2")] });
        if (sprint.mode === "partial empty") return response({ issues: [], isLast: false, nextPageToken: "next" });
        if (sprint.mode === "conflict") return response({ issues: [ticket("DEMO-2")], isLast: true, nextPageToken: "next" });
        return response({ issues: sprint.mode === "empty" ? [] : [ticket("DEMO-2")], isLast: sprint.mode !== "truncated" });
      }
      const candidates = [...parents.keys()].filter(key => !hidden.has(key)).map(ticket);
      return response({ issues: candidates.filter(matchesAssociation(jql)) });
    }
    const locator = path.match(/\/issue\/([^?]+)\?/)?.[1];
    const key = locator === "23" ? "DEMO-2" : locator;
    if (key) return parents.has(key) && !hidden.has(key) ? response(ticket(key)) : { ok: false, status: 404 };
    return fallback(path, options);
  } });
  return { fixture, parents, hidden, sprint };
}

test("an invalid issue context cannot reveal project drafts", async () => {
  const { fixture } = projectFixture();
  const title = "Plan the next customer launch";
  await save(fixture, title, { workScope: "unlinked" });
  const workspace = await fixture.call({}, undefined, "engineer");
  assert.equal(workspace.items[0].title, title);
  await inSequence(["", "  ", "DEMO-1?fields=project"], async id => {
    const denied = await fixture.call({}, { id }, "engineer");
    assert.ok(denied.error);
    assert.equal(denied.items, undefined);
    assert.ok(!JSON.stringify(denied).includes(title));
  });
});

test("issue resolution distinguishes direct, inherited, moved, grandchild, unrelated and unlinked work", async () => {
  const { fixture, parents } = projectFixture();
  await save(fixture, "Background");
  await save(fixture, "Private draft", { workScope: "unlinked" });
  await save(fixture, "Parent decision", { keys: "DEMO-1" });
  await save(fixture, "Dual link", { keys: "DEMO-1, DEMO-2" });
  const read = async (id: string) => (await fixture.call({}, { id }, "engineer")).items.map(entry => [entry.title, entry.origin]).toSorted(([left], [right]) => left.localeCompare(right));
  const background = ["Background", "Project"];
  assert.deepEqual(await read("DEMO-2"), [background, ["Dual link", "Direct"], ["Parent decision", "From DEMO-1"]]);
  assert.deepEqual(await read("DEMO-3"), [background, ["Dual link", "From DEMO-1"], ["Parent decision", "From DEMO-1"]]);
  assert.deepEqual(await read("DEMO-4"), [background]);
  assert.deepEqual(await read("DEMO-5"), [background]);
  parents.set("DEMO-2", "DEMO-5");
  assert.deepEqual(await read("DEMO-2"), [background, ["Dual link", "Direct"]]);
});

test("denied writes preserve stored values and hidden issues are absent from caller output", async () => {
  const { fixture, hidden } = projectFixture();
  await save(fixture, "Confidential trial", { keys: "DEMO-1", page: "55" });
  fixture.version = 12;
  const before = await fixture.call();
  const entry = before.items.find(row => row.title === "Confidential trial");
  assert.ok(entry);
  const { id } = entry;
  const { revision } = before;
  await inSequence([
    { action: "save", item: draft("Unauthorized edit") },
    { action: "remove" },
    { action: "review", version: 12 },
    { action: "linkCreated", issueIds: ["23"] },
  ], async (mutation) => {
    assert.ok((await fixture.call({ ...mutation, id, revision }, undefined, "engineer")).error);
    assert.deepEqual((await fixture.call()).items, before.items);
  });
  await inSequence(["OTHER-1", "DEMO-999"], async (key) => {
    const denied = await fixture.call({}, { id: key }, "engineer");
    assert.ok(denied.error);
    assert.equal(denied.items, undefined);
    assert.ok((await fixture.call({ action: "save", revision, item: draft("Foreign", { keys: key }) })).error);
    assert.deepEqual((await fixture.call()).items, before.items);
  });
  hidden.add("DEMO-1");
  const view = await fixture.call({}, undefined, "engineer");
  assert.doesNotMatch(JSON.stringify(view.items), /Confidential trial|DEMO-1/);
  assert.ok((await fixture.call({ action: "remove", revision, id })).error);
  hidden.clear();
  assert.deepEqual((await fixture.call()).items, before.items);
});

test("sprint resolution distinguishes empty, truncated and unavailable results", async () => {
  const { fixture, sprint } = projectFixture();
  await save(fixture, "Epic", { keys: "DEMO-1" });
  await inSequence(["normal", "truncated", "empty", "denied", "invalid", "conflict", "bad row", "bad key", "blank summary", "bad parent", "no status", "duplicate", "partial empty"], async (mode) => {
    sprint.mode = mode;
    const view = await fixture.call();
    const keys = ["normal", "truncated"].includes(mode) ? ["DEMO-2"] : [];
    assert.deepEqual(view.sprint.map((ticket: { key: string }) => ticket.key), keys);
    assert.deepEqual(view.items.find(entry => entry.title === "Epic")?.matches, keys);
    if (mode === "normal") assert.equal(view.notice, "");
    if (mode === "truncated") assert.match(view.notice, /first page|partial/i);
    if (!keys.length) {
      assert.match(view.notice, /\bsprints?\b/i);
      assert.match(view.notice, /entire project/i);
      if (mode === "partial empty") assert.match(view.notice, /partial|first page|incomplete/i);
      else if (mode === "empty") assert.match(view.notice, /\b(?:no|zero|0)\s+(?:(?:visible|active|sprint|matching|open) )*(?:work|issues|tasks|results|sprints)\b|empty|none found/i);
      else assert.match(view.notice, /unavailable|failed|could not|cannot|error/i);
    }
  });
});

test("context capacity and oversized inputs reject writes without losing existing items", async () => {
  const fixture = createForgeFixture();
  await inSequence([
    draft("Long", { why: "x".repeat(401) }),
    draft("Excess keys", { keys: "1,2,3,4,5,6,7,8,9" }),
  ], async item => {
    assert.ok((await fixture.call({ action: "save", revision: 0, item })).error);
    assert.deepEqual((await fixture.call()).items, []);
  });
  await inSequence(Array.from({ length: 25 }, (_, index) => index), (index) => save(fixture, "Item " + index));
  const before = await fixture.call();
  assert.ok((await fixture.call({ action: "save", revision: before.revision, item: draft("Overflow") })).error);
  assert.deepEqual((await fixture.call()).items.map(row => row.id).toSorted(), before.items.map(row => row.id).toSorted());
});

test("invalid calendar dates are rejected without changing a valid leap-day commitment", async () => {
  const fixture = createForgeFixture();
  await save(fixture, "Real leap day", { type: "Commitment", date: "2028-02-29" });
  const before = await fixture.call();
  const entry = before.items.find(row => row.title === "Real leap day");
  assert.ok(entry);
  const result = await fixture.call({
    action: "save", revision: before.revision, id: entry.id,
    item: draft("Impossible date", { type: "Commitment", date: "2027-02-29" }),
  });
  assert.equal(typeof result.error, "string", "A nonexistent calendar date must be refused");
  const stored = (await fixture.call()).items.find(row => row.id === entry.id);
  assert.equal(stored?.date, "2028-02-29");
  assert.equal(stored?.title, "Real leap day");
});
