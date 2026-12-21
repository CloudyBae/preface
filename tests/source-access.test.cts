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
  const allowed = (await read()).items.find(item => item.title === sample.title);
  assert.ok(allowed);
  assert.ok(allowed.source?.title);
  assert.equal(allowed.why, sample.why);
  fixture.version = null;
  const denied = await read();
  const restricted = denied.items.find(item => item.id === allowed.id);
  assert.ok(restricted?.restricted);
  assert.equal(restricted.source, undefined);
  assert.equal(restricted.page, undefined);
  assert.ok(!JSON.stringify(denied).includes(sample.why));
  assert.ok(!JSON.stringify(denied).includes(allowed.source.title));
  fixture.version = 12;
  const restored = (await read()).items.find(item => item.id === allowed.id);
  assert.equal(restored?.reviewed, allowed.reviewed);
  assert.equal(restored?.freshness, "Review needed");
});
