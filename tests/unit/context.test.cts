const { test }: typeof import("node:test") = require("node:test");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { clean, relation, freshness }: import("../../src/rules.ts").RuleFunctions = require("../../src/rules.ts");
const sample = {
  type: "Commitment",
  title: "Release API",
  why: "Allow validation",
  status: "Confirmed",
  keys: "demo-1",
  page: "55",
};
test("deduplicates keys and matches exact, parent and unrelated work", () => {
  const x = clean({ ...sample, keys: "demo-1, DEMO-1" });
  assert.deepEqual(x.keys, ["DEMO-1"]);
  assert.equal(relation(x, { key: "DEMO-1" }), "Direct");
  assert.equal(relation(x, { key: "DEMO-2", parent: "DEMO-1" }), "From DEMO-1");
  assert.equal(relation(x, { key: "DEMO-3" }), "");
});
test("rejects non-HTTPS links, bad IDs, malformed keys and contradictory work scopes", () => {
  for (const item of [
    { url: "javascript:alert(1)", page: "" },
    { page: "../x" },
    { keys: "DEMO-1", workScope: "unlinked" },
    { keys: "", workScope: "linked" },
    { keys: "," },
    { keys: "X-1 OR project=BAD" },
  ])
    assert.throws(() => clean({ ...sample, ...item }));
});
test("a source needs two valid versions before it can be compared", () => {
  for (const invalid of [undefined, null, 0, -1, 1.5, "11", Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(freshness(invalid, 11), "Unavailable");
    assert.equal(freshness(11, invalid), "Unavailable");
  }
  assert.equal(freshness(11, 11), "Reviewed");
  assert.equal(freshness(11, 12), "Review needed");
});

test("a direct association takes precedence over the same entry on the parent", () => {
  const entry = clean({ ...sample, keys: "DEMO-1, DEMO-2" });
  assert.equal(relation(entry, { key: "DEMO-2", parent: "DEMO-1" }), "Direct");
});

test("project background and unlinked work differ even when neither has an issue key", () => {
  const ticket = { key: "DEMO-2" };
  assert.equal(relation({ keys: [] }, ticket), "Project");
  assert.equal(relation({ keys: [], workScope: "unlinked" }, ticket), "");
});
