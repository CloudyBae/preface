const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../../../tests/support/forge.cts").Tools = require("../../../tests/support/forge.cts");

async function inSequence<T>(cases: readonly T[], check: (value: T) => Promise<void>) {
  await cases.reduce((previous, value) => previous.then(() => check(value)), Promise.resolve());
}

const response = (data: unknown) => ({ ok: true, json: () => data });

function draft(title: string, extras = {}) {
  return { title, type: "Objective", why: "Allow customer validation", status: "Confirmed", ...extras };
}

async function save(fixture: ReturnType<typeof createForgeFixture>, title: string, extras = {}) {
  const result = await fixture.call({ action: "save", revision: fixture.state?.revision ?? 0, item: draft(title, extras) });
  assert.deepEqual(result, { saved: true });
}

test("Jira-only project creates, edits, reloads and removes every context type", async () => {
  const fixture = createForgeFixture();
  fixture.version = null;
  assert.deepEqual((await fixture.call()).items, []);
  await inSequence(["Objective", "Commitment", "Requirement", "Decision", "Reference"], async (type) => {
    const extras = type === "Reference" ? { type, url: "https://example.org/plan" } : { type };
    await save(fixture, type, extras);
    const [entry] = (await fixture.call()).items;
    assert.equal(entry.type, type);
    const item = draft(type + " revised", extras);
    assert.deepEqual(await fixture.call({ action: "save", id: entry.id, revision: fixture.state.revision, item }), { saved: true });
    const [updated] = (await fixture.call()).items;
    assert.equal(updated.title, item.title);
    assert.equal(updated.id, entry.id);
    if (type === "Reference") assert.equal(updated.url, extras.url);
    assert.deepEqual(await fixture.call({ action: "remove", id: entry.id, revision: fixture.state.revision }), { saved: true });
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
      if (jql.includes("openSprints")) {
        if (sprint.mode === "denied") return { ok: false, status: 403 };
        return response({ issues: sprint.mode === "empty" ? [] : [ticket("DEMO-2")], isLast: sprint.mode !== "truncated" });
      }
      const keys = jql.match(/key in \(([^)]+)\)/)[1].split(",");
      return response({ issues: keys.filter((key: string) => parents.has(key) && !hidden.has(key)).map(ticket) });
    }
    const key = path.match(/\/issue\/([^?]+)\?/)?.[1];
    if (key) return parents.has(key) && !hidden.has(key) ? response(ticket(key)) : { ok: false, status: 404 };
    return fallback(path, options);
  } });
  return { fixture, parents, hidden, sprint };
}

test("issue resolution distinguishes direct, inherited, moved, grandchild, unrelated and unlinked work", async () => {
  const { fixture, parents } = projectFixture();
  await save(fixture, "Background");
  await save(fixture, "Private draft", { workScope: "unlinked" });
  await save(fixture, "Parent decision", { keys: "DEMO-1" });
  await save(fixture, "Dual link", { keys: "DEMO-1, DEMO-2" });
  const read = async (id: string) => (await fixture.call({}, { id }, "engineer")).items.map((entry: {title: string; origin: string}) => [entry.title, entry.origin]);
  const background = ["Background", "Project"];
  assert.deepEqual(await read("DEMO-2"), [["Dual link", "Direct"], ["Parent decision", "From DEMO-1"], background]);
  assert.deepEqual(await read("DEMO-3"), [["Dual link", "From DEMO-1"], ["Parent decision", "From DEMO-1"], background]);
  assert.deepEqual(await read("DEMO-4"), [background]);
  assert.deepEqual(await read("DEMO-5"), [background]);
  parents.set("DEMO-2", "DEMO-5");
  assert.deepEqual(await read("DEMO-2"), [["Dual link", "Direct"], background]);
});

test("denied writes preserve stored values and hidden issues are absent from caller output", async () => {
  const { fixture, hidden } = projectFixture();
  await save(fixture, "Confidential trial", { keys: "DEMO-1", page: "55" });
  const before = structuredClone(fixture.state);
  const { id } = before.items[0];
  await inSequence(["save", "remove", "review", "linkCreated"], async (action) => {
    assert.match((await fixture.call({ action, id, revision: 1 }, undefined, "engineer")).error ?? "", /admin/i);
    assert.deepEqual(fixture.state, before);
  });
  await inSequence(["OTHER-1", "DEMO-999"], async (key) => {
    assert.ok((await fixture.call({ action: "save", revision: 1, item: draft("Foreign", { keys: key }) })).error);
    assert.deepEqual(fixture.state, before);
  });
  hidden.add("DEMO-1");
  const view = await fixture.call({}, undefined, "engineer");
  assert.deepEqual(view.items, []);
  assert.doesNotMatch(JSON.stringify(view.items), /Confidential trial|DEMO-1/);
  assert.ok((await fixture.call({ action: "remove", revision: 1, id })).error);
  assert.deepEqual(fixture.state, before);
});

test("sprint resolution distinguishes empty, truncated and unavailable results", async () => {
  const { fixture, sprint } = projectFixture();
  await save(fixture, "Epic", { keys: "DEMO-1" });
  await inSequence(["normal", "truncated", "empty", "denied"], async (mode) => {
    sprint.mode = mode;
    const view = await fixture.call();
    const keys = ["normal", "truncated"].includes(mode) ? ["DEMO-2"] : [];
    assert.deepEqual(view.sprint.map((ticket: { key: string }) => ticket.key), keys);
    assert.deepEqual(view.items[0].matches, keys);
    assert.equal(view.notice, ({ truncated: "Showing the first page of active sprint work.", denied: "Sprint data unavailable. Showing project context." } as Record<string,string>)[mode] ?? "");
  });
});

test("context capacity and oversized inputs reject writes without losing existing items", async () => {
  const fixture = createForgeFixture();
  await inSequence(Array.from({ length: 25 }, (_, index) => index), (index) => save(fixture, "Item " + index));
  const before = structuredClone(fixture.state);
  await inSequence([
    [draft("Overflow"), /25/],
    [draft("Long", { why: "x".repeat(401) }), /too long/],
    [draft("Excess keys", { keys: "1,2,3,4,5,6,7,8,9" }), /8/],
  ] as const, async ([item, reason]) => {
    assert.match((await fixture.call({ action: "save", revision: 25, item })).error ?? "", reason);
    assert.deepEqual(fixture.state, before);
  });
});

test("invalid calendar dates are rejected without changing a valid leap-day commitment", async () => {
  const fixture = createForgeFixture();
  await save(fixture, "Real leap day", { type: "Commitment", date: "2028-02-29" });
  const before = structuredClone(fixture.state);
  const result = await fixture.call({
    action: "save", revision: 1, id: before.items[0].id,
    item: draft("Impossible date", { type: "Commitment", date: "2027-02-29" }),
  });
  assert.equal(typeof result.error, "string", "A nonexistent calendar date must be refused");
  assert.deepEqual(fixture.state, before);
});
