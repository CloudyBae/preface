const { test }: typeof import("node:test") = require("node:test");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { createForgeFixture }: import("./support/forge.cts").Tools = require("./support/forge.cts");

const sample = {
  type: "Commitment",
  title: "DEMO-1 release commitment",
  why: "Give DEMO-1 time to validate the release.",
  status: "Confirmed",
  keys: "DEMO-1",
  page: "",
};

async function rejectsWithoutChanging(fixture: ReturnType<typeof createForgeFixture>, item: Record<string, unknown>) {
  const before = structuredClone(fixture.state);
  assert.ok((await fixture.call({ action: "save", id: before.items[0]?.id, revision: before.revision, item })).error);
  assert.deepEqual(fixture.state, before);
}

test("an edit cannot broaden linked rationale without an explicit project scope", async () => {
  const fixture = createForgeFixture();
  assert.equal((await fixture.call({ action: "save", revision: 0, item: sample })).saved, true);
  const id = fixture.state.items[0].id;
  const before = structuredClone(fixture.state);
  const invalid = {
    type: sample.type,
    title: "Updated release commitment",
    why: sample.why,
    status: sample.status,
    page: "",
  };
  const result = await fixture.call({ action: "save", id, revision: before.revision, item: invalid });
  assert.match(result.error ?? "", /project|scope|visibility/i);
  assert.deepEqual(fixture.state, before);
  assert.deepEqual((await fixture.call({}, { id: "26" })).items, []);

  assert.equal((await fixture.call({ action: "save", id, revision: before.revision, item: { ...sample, title: "Corrected commitment" } })).saved, true);
  assert.equal(fixture.state.revision, before.revision + 1);
  assert.deepEqual((await fixture.call({}, { id: "26" })).items, []);

  const linked = fixture.state.items[0];
  assert.equal((await fixture.call({ action: "save", id, revision: fixture.state.revision, item: {
    ...sample, title: "Authorized project commitment", keys: "", workScope: "project",
  } })).saved, true);
  assert.equal(fixture.state.items[0].id, linked.id);
  assert.equal(fixture.state.items[0].workScope, "project");
  assert.equal((await fixture.call({}, { id: "26" })).items[0].title, "Authorized project commitment");
});

test("malformed keys and scope leave the saved entry and revision unchanged", async () => {
  const fixture = createForgeFixture();
  assert.equal((await fixture.call({ action: "save", revision: 0, item: sample })).saved, true);
  await Promise.all([
    { ...sample, title: "Cleared keys", keys: "" },
    { ...sample, title: "Null keys", keys: null, workScope: "project" },
    { ...sample, title: "False keys", keys: false, workScope: "project" },
    { ...sample, title: "Null scope", keys: "DEMO-1", workScope: null },
    { ...sample, title: "False scope", keys: "DEMO-1", workScope: false },
  ].map(item => rejectsWithoutChanging(fixture, item)));
});

test("the public handler rejects competing sources and credentialed HTTPS URLs", async () => {
  const fixture = createForgeFixture();
  await Promise.all([
    { ...sample, page: "55", url: "https://release.example/" },
    { ...sample, url: "https://person:secret@release.example/" },
  ].map(item => rejectsWithoutChanging(fixture, item)));
});
