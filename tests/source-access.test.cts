const { test }: typeof import("node:test") = require("node:test");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { createForgeFixture }: import("./support/forge.cts").Tools = require("./support/forge.cts");

const sample = {
  type: "Commitment",
  title: "Release API",
  why: "Allow validation",
  status: "Confirmed",
  keys: "DEMO-1",
  page: "55",
};

test("revoking a reader's page access removes source-derived details on their next read", async () => {
  const fixture = createForgeFixture();
  const saved = await fixture.call({ action: "save", revision: 0, item: sample });
  assert.equal(saved.saved, true);
  const read = () => fixture.call({}, { id: "23" }, "engineer");
  const allowed = await read();
  assert.equal(allowed.items[0].source?.title, "Example");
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
