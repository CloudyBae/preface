const { test }: typeof import("node:test") = require("node:test");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const sample = {
  type: "Commitment",
  title: "Release API",
  why: "Allow validation",
  status: "Confirmed",
  keys: "demo-1",
  page: "55",
};
const { createForgeFixture }: import("./support/forge.cts").Tools = require("./support/forge.cts");
let fixture: ReturnType<typeof createForgeFixture>;
let call: typeof fixture.call;
test.beforeEach(() => {
  fixture = createForgeFixture();
  call = fixture.call;
});
async function entryFor(title: string, issue?: {id: string}) {
  const entry = (await call({}, issue)).items.find(item => item.title === title);
  assert.ok(entry);
  return entry;
}

test("only authorized writes persist, and reviewing an obsolete page version leaves the warning pending", async () => {
  const save = { action: "save", revision: 0, item: sample };
  fixture.admin = false;
  assert.ok((await call(save)).error);
  assert.deepEqual((await call()).items, []);
  fixture.admin = true;
  assert.equal((await call(save)).saved, true);
  fixture.browse = false;
  const denied = await call();
  assert.ok(denied.error);
  assert.equal(denied.items, undefined);
  fixture.browse = true;
  assert.ok((await call({ ...save, item: { ...sample, title: "Stale draft" } })).error);
  assert.ok(!(await call()).items.some(item => item.title === "Stale draft"));
  const first = await entryFor(sample.title);
  assert.deepEqual(first.matches, ["DEMO-2"]);
  fixture.version = 12;
  assert.equal((await entryFor(sample.title, { id: "23" })).freshness, "Review needed");
  const review = { action: "review", id: first.id, revision: (await call()).revision, version: 12 };
  fixture.version = 13;
  assert.ok((await call(review)).error);
  assert.equal((await entryFor(sample.title)).reviewed, 11);
  assert.equal((await call({ ...review, version: 13 })).saved, true);
  assert.equal((await entryFor(sample.title)).freshness, "Reviewed");
  fixture.access = false;
  assert.deepEqual((await call()).items, []);
});

test("unlinked commitments stay out of ticket results until Product confirms the issue", async () => {
  const item = { ...sample, keys: "", workScope: "unlinked" };
  assert.equal((await call({ action: "save", revision: 0, item })).saved, true);
  const entry = await entryFor(item.title);
  const edited = { ...sample, keys: "", title: "Updated commitment" };
  assert.equal((await call({ action: "save", item: edited, id: entry.id, revision: (await call()).revision })).saved, true);
  assert.deepEqual((await entryFor(edited.title)).matches, []);
  assert.deepEqual((await call({}, { id: "23" })).items, []);
  const link = { action: "linkCreated", id: entry.id, issueIds: ["23"], revision: (await call()).revision };
  fixture.admin = false;
  assert.ok((await call(link)).error);
  fixture.admin = true;
  fixture.version = null;
  assert.ok((await call(link)).error);
  fixture.version = 11;
  assert.ok((await call({ ...link, revision: 0 })).error);
  assert.deepEqual((await call({}, { id: "23" })).items, []);
  assert.equal((await call(link)).saved, true);
  const confirmed = await call();
  assert.equal((await call(link)).saved, true);
  assert.equal((await call()).revision, confirmed.revision);
  assert.deepEqual((await entryFor(edited.title)).keys, ["DEMO-2"]);
  assert.equal((await entryFor(edited.title, { id: "23" })).origin, "Direct");
  assert.deepEqual((await call({}, { id: "DEMO-1" })).items, []);
});

test("confirming a new issue preserves a legacy project-wide entry", async () => {
  fixture.state = { revision: 7, items: [{ ...sample, keys: [], id: "objective" }] };
  assert.equal((await call({ action: "linkCreated", id: "objective", issueIds: ["23"], revision: 7 })).saved, true);
  assert.equal((await entryFor(sample.title, { id: "23" })).origin, "Project");
  assert.equal((await entryFor(sample.title, { id: "DEMO-1" })).origin, "Project");
});

test("confirming a created issue uses its originating project and rejects a foreign response", async () => {
  const foreign = createForgeFixture({ projectId: "42", requestJira(path, options, fallback) {
    const response = fallback(path, options);
    if (path.includes("/issue/24?")) return { ok: true, status: 200, json: () => ({
      id: "24", key: "OTHER-3", fields: { project: { id: "99" }, summary: "Foreign issue", status: { name: "Open" } },
    }) };
    return response;
  } });
  const item = { ...sample, title: "Unlinked delivery", keys: "", page: "", workScope: "unlinked" };
  assert.equal((await foreign.call({ action: "save", revision: 0, item })).saved, true);
  const before = structuredClone(foreign.state);
  const rejected = await foreign.call({ action: "linkCreated", id: before.items[0].id, issueIds: ["24"], revision: before.revision });
  assert.ok(rejected.error);
  assert.deepEqual(foreign.state, before);
});

for (const failure of ["rejected", "malformed"] as const) {
  test(`a ${failure} Jira lookup preserves independent facts and suppresses unverified links`, async () => {
    const reader = createForgeFixture({ requestJira(path, options, fallback) {
      if (!path.includes("/search/jql")) return fallback(path, options);
      if (failure === "rejected") return { ok: false, status: 503 };
      return { ok: true, json: () => ({ issues: [{ key: "DEMO-1" }, { key: "DEMO-9" }, {}], isLast: true }) };
    } });
    reader.state = { revision: 2, items: [
      { ...sample, title: "Release window", why: "Keep validation on schedule.", keys: [], page: "", id: "independent" },
      { ...sample, title: "Private title", why: "Private constraint", keys: ["DEMO-1", "DEMO-9"], page: "", id: "withheld" },
    ] };
    const original = structuredClone(reader.state);
    const result = await reader.call({}, { id: "23" }, "engineer");
    assert.equal(result.associationStatus, "partial");
    assert.deepEqual(result.items.map(item => [item.id, item.why, item.keys]), [["independent", "Keep validation on schedule.", []]]);
    assert.doesNotMatch(JSON.stringify(result), /Private title|Private constraint|DEMO-9|withheld|503|Jira returned/);
    assert.deepEqual(reader.state, original);
  });
}

for (const [name, pagination, status, visible] of [
  ["invalid last-page flag", { isLast: "false" }, "partial", []],
  ["invalid continuation token", { nextPageToken: false }, "partial", []],
  ["contradictory page markers", { isLast: true, nextPageToken: "more" }, "partial", []],
  ["a continuation token", { nextPageToken: "continue" }, "partial", ["linked"]],
  ["a first page", { isLast: false, nextPageToken: "more" }, "partial", ["linked"]],
  ["a complete page", { isLast: true, nextPageToken: null }, "complete", ["linked"]],
] as const) {
  test(`Jira association visibility with ${name}`, async () => {
    const reader = createForgeFixture({ requestJira(path, options, fallback) {
      if (!path.includes("/search/jql")) return fallback(path, options);
      return { ok: true, json: () => ({ issues: [{ key: "DEMO-1" }], ...pagination }) };
    } });
    reader.state = { revision: 1, items: [
      { ...sample, keys: ["DEMO-1"], page: "", id: "linked" },
      { ...sample, title: "Other customer", keys: ["DEMO-1", "DEMO-9"], page: "", id: "mixed" },
    ] };
    const result = await reader.call({}, { id: "23" }, "engineer");
    assert.equal(result.associationStatus, status);
    assert.deepEqual(result.items.map(item => item.id), visible);
    assert.doesNotMatch(JSON.stringify(result), /Other customer|DEMO-9|mixed/);
  });
}
