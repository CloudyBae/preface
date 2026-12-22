const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { assertSprintFallback, assertSprintCoverage }: import("../../../tests/support/sprint-notice.cts").NoticeChecks = require("../../../tests/support/sprint-notice.cts");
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
  const sprint: { count: number; markers: Record<string, unknown> | null } = { count: 1, markers: { isLast: true } };
  function ticket(key: string) {
    const parent = parents.get(key);
    return { key, fields: { project: { id: key.startsWith("OTHER") ? "13" : "12" }, summary: key, status: { name: "Open" }, parent: parent ? { key: parent } : null } };
  }
  const fixture = createForgeFixture({ requestJira(path, options, fallback) {
    if (path.includes("/search/jql")) {
      const { jql } = JSON.parse(options.body);
      if (/\bopenSprints\b/i.test(jql)) {
        if (sprint.markers === null) return { ok: false, status: 403 };
        const issues = Array.from({ length: sprint.count }, (_, index) => ticket("DEMO-" + (index + 2)));
        return response({ issues, ...sprint.markers });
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

test("sprint resolution discloses incomplete pages and preserves only a safe capped list", async () => {
  const { fixture, sprint } = projectFixture();
  await save(fixture, "Epic", { keys: "DEMO-1" });
  async function verifyPage(count: number, markers: typeof sprint.markers, shown: number, outcome: "complete" | "partial" | "empty" | "unavailable") {
    Object.assign(sprint, { count, markers });
    const view = await fixture.call();
    const expected = Array.from({ length: shown }, (_, index) => "DEMO-" + (index + 2));
    assert.deepEqual(view.sprint.map(ticket => ticket.key), expected);
    assert.deepEqual(view.items.find(entry => entry.title === "Epic")?.matches, expected.slice(0, 2));
    if (outcome === "complete") assert.equal(view.notice, "");
    else if (!shown) assertSprintFallback(view.notice, outcome);
    else assertSprintCoverage(view.notice, shown);
  }
  await verifyPage(1, {}, 1, "complete");
  await verifyPage(49, { isLast: true }, 49, "complete");
  await verifyPage(49, { isLast: false }, 49, "partial");
  await verifyPage(50, { isLast: true, nextPageToken: null }, 50, "complete");
  await verifyPage(50, { nextPageToken: "next" }, 50, "partial");
  await verifyPage(1, { isLast: false }, 1, "partial");
  await verifyPage(51, { isLast: true }, 50, "partial");
  await verifyPage(51, { nextPageToken: "next" }, 50, "partial");
  await verifyPage(0, { isLast: true }, 0, "empty");
  await verifyPage(0, { nextPageToken: "next" }, 0, "partial");
  await verifyPage(0, { isLast: "false" }, 0, "unavailable");
  await verifyPage(1, { isLast: 0, nextPageToken: false }, 0, "unavailable");
  await verifyPage(1, { isLast: true, nextPageToken: "unexpected" }, 0, "unavailable");
  await verifyPage(1, null, 0, "unavailable");
  const fields = { summary: "Validate", status: { name: "Open" } };
  const valid = { key: "DEMO-2", fields };
  const firstPage = Array.from({ length: 50 }, (_, index) => ({ key: "DEMO-" + (index + 2), fields }));
  await inSequence([
    [{ fields: {} }],
    [valid, { key: "DEMO-3?bad", fields }],
    [{ key: "DEMO-2", fields: { ...fields, summary: " " } }],
    [{ key: "DEMO-2", fields: { ...fields, parent: {} } }],
    [{ key: "DEMO-2", fields: { summary: "Validate" } }],
    [valid, valid],
    [...firstPage, valid],
    [...firstPage, { fields: {} }],
  ], issues => verifyPage(issues.length, { issues, isLast: true }, 0, "unavailable"));
});

test("the 25-entry limit blocks creation but permits editing without losing other entries", async () => {
  const fixture = createForgeFixture();
  const limit = "x".repeat(400);
  await save(fixture, "First", { why: limit });
  const first = fixture.state.items[0];
  assert.equal(first.why, limit);
  const original = structuredClone(fixture.state);
  assert.ok((await fixture.call({ action: "save", id: first.id, revision: 1, item: draft("Long", { why: limit + "x" }) })).error);
  assert.deepEqual(fixture.state, original);
  await inSequence(Array.from({ length: 24 }, (_, index) => index), index => save(fixture, "Item " + index));
  const before = structuredClone(fixture.state);
  assert.equal(before.items.length, 25);
  assert.ok((await fixture.call({ action: "save", revision: before.revision, item: draft("Overflow") })).error);
  assert.deepEqual(fixture.state, before);
  assert.equal((await fixture.call({ action: "save", revision: before.revision, id: first.id, item: draft("Corrected") })).saved, true);
  const remaining = (await fixture.call()).items;
  assert.equal(remaining.find(entry => entry.id === first.id)?.title, "Corrected");
  assert.deepEqual(remaining.map(item => item.id).toSorted(), before.items.map(item => item.id).toSorted());
});

test("a draft can link eight accessible issues and a ninth cannot replace the saved scope", async () => {
  const fixture = createForgeFixture({ requestJira(path, options, fallback) {
    const key = path.match(/\/issue\/(DEMO-[1-9])\?/)?.[1];
    return key ? response({ key, fields: { project: { id: "12" }, summary: key } }) : fallback(path, options);
  } });
  const keys = Array.from({ length: 9 }, (_, index) => "DEMO-" + (index + 1));
  const item = (count: number) => draft("Linked", { keys: keys.slice(0, count).join(", "), workScope: "linked" });
  await inSequence([7, 8], async count => {
    const result = await fixture.call({ action: "save", id: fixture.state.items[0]?.id, revision: fixture.state.revision, item: item(count) });
    assert.equal(result.saved, true);
    assert.equal(fixture.state.items.length, 1);
    assert.deepEqual(fixture.state.items[0].keys.toSorted(), keys.slice(0, count));
  });
  const before = structuredClone(fixture.state);
  assert.ok((await fixture.call({ action: "save", id: before.items[0].id, revision: before.revision, item: item(9) })).error);
  assert.deepEqual(fixture.state, before);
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
