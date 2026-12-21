const { test }: typeof import("node:test") = require("node:test");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { createForgeFixture }: import("./support/forge.cts").Tools = require("./support/forge.cts");

const sample = {
  type: "Commitment",
  title: "Release API",
  why: "Allow validation",
  owner: "Private owner",
  date: "2027-01-08",
  status: "Confirmed",
  keys: "DEMO-1",
  page: "55",
};

test("revoking a reader's page access removes source-derived details on their next read", async () => {
  const fixture = createForgeFixture();
  const saved = await fixture.call({ action: "save", revision: 0, item: sample });
  assert.equal(saved.saved, true);
  const read = () => fixture.call({}, { id: "23" }, "engineer");
  const initial = await read();
  assert.equal(initial.sourceStatus, "complete");
  const allowed = initial.items.find(item => item.title === sample.title);
  assert.ok(allowed);
  assert.ok(allowed.source?.title);
  assert.equal(allowed.reviewed, 11);
  assert.equal(allowed.why, sample.why);
  fixture.version = null;
  const denied = await read();
  const restricted = denied.items.find(item => item.id === allowed.id);
  assert.equal(denied.sourceStatus, "complete");
  assert.ok(restricted?.restricted);
  assert.equal(restricted.source, undefined);
  assert.equal(restricted.page, undefined);
  assert.equal(restricted.url, undefined);
  assert.equal(restricted.reviewed, undefined);
  assert.equal(restricted.owner, undefined);
  assert.equal(restricted.date, undefined);
  assert.ok(!JSON.stringify(denied).includes(sample.why));
  assert.ok(!JSON.stringify(denied).includes(allowed.source.title));
  fixture.version = 12;
  const restored = (await read()).items.find(item => item.id === allowed.id);
  assert.equal(restored?.reviewed, allowed.reviewed);
  assert.equal(restored?.freshness, "Review needed");
});

for (const failure of ["server", "throw", "malformed"] as const) {
  test(`page lookup (${failure}) marks the ticket partial and keeps independent context`, async () => {
    const fixture = createForgeFixture();
    await fixture.call({ action: "save", revision: 0, item: { ...sample, page: "" } });
    await fixture.call({ action: "save", revision: 1, item: { ...sample, title: "Page backed", why: "Protected page rationale" } });
    const original = structuredClone(fixture.state);
    assert.equal(original.items.find(item => item.page === "55")?.reviewed, 11);
    fixture.sourceFailure = failure;
    const result = await fixture.call({}, { id: "23" }, "engineer");
    assert.equal(result.sourceStatus, "partial");
    assert.ok(result.items.some(item => item.title === sample.title && item.why === sample.why));
    const redacted = result.items.find(item => item.restricted);
    assert.ok(redacted);
    assert.equal(redacted.source, undefined);
    assert.equal(redacted.page, undefined);
    assert.equal(redacted.url, undefined);
    assert.equal(redacted.reviewed, undefined);
    assert.equal(redacted.owner, undefined);
    assert.equal(redacted.date, undefined);
    assert.doesNotMatch(JSON.stringify(result), /Protected page rationale|Page backed|Example/);
    assert.deepEqual(fixture.state, original);
  });
}

test("a hidden Jira association cannot affect source status or expose its ID", async () => {
  const fixture = createForgeFixture();
  fixture.state = { revision: 1, items: [{
    id: "hidden-item", type: "Requirement", title: "Hidden source", why: "Hidden rationale", status: "Confirmed", keys: ["DEMO-1", "DEMO-404"], page: "55",
  }] };
  fixture.sourceFailure = "server";
  const result = await fixture.call({}, { id: "23" }, "engineer");
  assert.equal(result.sourceStatus, "complete");
  assert.deepEqual(result.items, []);
  assert.doesNotMatch(JSON.stringify(result), /DEMO-404|hidden-item|Hidden source|Hidden rationale/);
});
