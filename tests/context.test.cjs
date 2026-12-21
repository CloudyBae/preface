const test = require("node:test"),
  assert = require("node:assert/strict");
const { clean } = require("../src/rules");
const sample = {
  type: "Commitment",
  title: "Release API",
  why: "Allow validation",
  status: "Confirmed",
  keys: "demo-1",
  page: "55",
};
const { createForgeFixture } = require("./support/forge.cjs");

test("read/write and review flow with simulated Jira, Confluence and KVS", async () => {
  const fixture = createForgeFixture();
  const { call } = fixture;
  fixture.browse = false;
  assert.match((await call()).error, /access/);
  fixture.browse = true;
  const save = { action: "save", revision: 0, item: sample };
  assert.match((await call(save, undefined, "engineer")).error, /admin/);
  assert.equal((await call(save)).saved, true);
  assert.match((await call(save)).error, /Refresh/);
  const first = (await call()).items[0];
  assert.equal(first.reviewed, 11);
  assert.deepEqual(first.matches, ["DEMO-2"]);
  fixture.version = 12;
  const next = (await call({}, { id: "23" })).items[0];
  assert.equal(next.origin, "From DEMO-1");
  assert.equal(next.freshness, "Review needed");
  const review = { action: "review", id: first.id, revision: 1, version: 12 };
  fixture.version = 13;
  assert.match((await call(review)).error, /changed/);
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
  const fixture = createForgeFixture();
  const { call } = fixture;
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
  assert.match((await call(link, undefined, "engineer")).error, /admin/);
  fixture.version = null;
  assert.match((await call(link)).error, /unavailable/);
  fixture.version = 11;
  assert.match((await call({ ...link, revision: 0 })).error, /Refresh/);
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
  const fixture = createForgeFixture();
  const { call } = fixture;
  fixture.state = { revision: 7, items: [{ ...sample, keys: [], id: "objective" }] };
  assert.equal((await call({ action: "linkCreated", id: "objective", issueIds: ["23"], revision: 7 })).saved, true);
  assert.equal(fixture.state.revision, 7);
  assert.deepEqual(fixture.state.items[0].keys, []);
  assert.equal((await call({}, { id: "23" })).items[0].origin, "Project");
});

test("revoking a reader's page access removes source-derived details on their next read", async () => {
  const fixture = createForgeFixture();
  const saved = await fixture.call({ action: "save", revision: 0, item: sample });
  assert.equal(saved.saved, true);
  const read = () => fixture.call({}, { id: "23" }, "engineer");
  const allowed = await read();
  assert.equal(allowed.items[0].source.title, "Example");
  assert.equal(allowed.items[0].why, sample.why);
  const stored = structuredClone(fixture.state);
  fixture.version = null;
  const restricted = await read();
  assert.equal(restricted.items[0].restricted, true);
  assert.equal(restricted.items[0].source, undefined);
  assert.equal(restricted.items[0].page, undefined);
  assert.notEqual(restricted.items[0].why, sample.why);
  assert.deepEqual(fixture.state, stored);
});
