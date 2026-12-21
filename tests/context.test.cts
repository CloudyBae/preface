const { test }: typeof import("node:test") = require("node:test");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { clean }: import("../src/rules.ts").RuleFunctions = require("../src/rules.ts");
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
test("read/write and review flow with simulated Jira, Confluence and KVS", async () => {
  fixture.browse = false;
  assert.match((await call()).error ?? "", /access/);
  fixture.browse = true;
  const save = { action: "save", revision: 0, item: sample };
  fixture.admin = false;
  assert.match((await call(save)).error ?? "", /admin/);
  fixture.admin = true;
  assert.equal((await call(save)).saved, true);
  assert.match((await call(save)).error ?? "", /Refresh/);
  const first = (await call()).items[0];
  assert.equal(first.reviewed, 11);
  assert.deepEqual(first.matches, ["DEMO-2"]);
  fixture.version = 12;
  const next = (await call({}, { id: "23" })).items[0];
  assert.equal(next.origin, "From DEMO-1");
  assert.equal(next.freshness, "Review needed");
  const review = { action: "review", id: first.id, revision: 1, version: 12 };
  fixture.version = 13;
  assert.match((await call(review)).error ?? "", /changed/);
  assert.equal((await call({ ...review, version: 13 })).saved, true);
  assert.equal((await call()).items[0].freshness, "Reviewed");
  fixture.version = null;
  const redacted = (await call()).items[0];
  assert.equal(redacted.restricted, true);
  assert.equal(redacted.page, undefined);
  assert.notEqual(redacted.why, sample.why);
  fixture.access = false;
  assert.deepEqual((await call()).items, []);
});

test("unlinked commitments stay out of ticket results until Product confirms the issue", async () => {
  fixture.admin = true;
  fixture.version = 11;
  fixture.access = true;
  const item = { ...sample, keys: "", workScope: "unlinked" };
  assert.throws(() => clean({ ...item, keys: "DEMO-1" }));
  assert.throws(() => clean({ ...item, workScope: "linked" }));
  assert.throws(() => clean({ ...item, keys: "," }));
  assert.equal((await call({ action: "save", revision: 0, item })).saved, true);
  const [entry] = (await call()).items;
  const legacyEdit = { ...sample, keys: "", title: "Updated commitment" };
  assert.equal((await call({ action: "save", item: legacyEdit, id: entry.id, revision: 1 })).saved, true);
  assert.equal(fixture.state.items[0].workScope, "unlinked");
  assert.deepEqual(entry.matches, []);
  assert.deepEqual((await call({}, { id: "23" })).items, []);
  const link = { action: "linkCreated", id: entry.id, issueIds: ["23"], revision: 2 };
  fixture.admin = false;
  assert.match((await call(link)).error ?? "", /admin/);
  fixture.admin = true;
  fixture.version = null;
  assert.match((await call(link)).error ?? "", /unavailable/);
  fixture.version = 11;
  assert.match((await call({ ...link, revision: 0 })).error ?? "", /Refresh/);
  assert.equal(fixture.state.revision, 2);
  assert.equal((await call(link)).saved, true);
  assert.equal((await call(link)).saved, true);
  assert.equal(fixture.state.revision, 3);
  assert.equal(fixture.state.items[0].workScope, "linked");
  assert.deepEqual(fixture.state.items[0].keys, ["DEMO-2"]);
  assert.equal((await call({}, { id: "23" })).items[0].origin, "Direct");
  assert.deepEqual((await call({}, { id: "DEMO-1" })).items, []);
});

test("confirming a new issue preserves a legacy project-wide entry", async () => {
  fixture.state = { revision: 7, items: [{ ...sample, keys: [], id: "objective" }] };
  assert.equal((await call({ action: "linkCreated", id: "objective", issueIds: ["23"], revision: 7 })).saved, true);
  assert.equal(fixture.state.revision, 7);
  assert.deepEqual(fixture.state.items[0].keys, []);
  assert.equal((await call({}, { id: "23" })).items[0].origin, "Project");
});
