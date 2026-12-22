const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("./support/forge.cts").Tools = require("./support/forge.cts");

const malformedKeys = [
  { label: "invalid nonempty", key: "not-a-Jira-key" },
  { label: "missing", key: undefined },
  { label: "array containing a valid", key: ["DEMO-3"] },
];

const fields = { project: { id: "12" }, summary: "Private service diagnostic" };
const draft = { type: "Decision", title: "Example decision", why: "Explain the rollout.", status: "Confirmed", keys: "DEMO-3", workScope: "linked" };
const save = { action: "save", revision: 0, item: draft };
const malformedIssue = (key: unknown) => ({
  ok: true,
  status: 200,
  json: () => key === undefined ? { fields } : { key, fields },
});

const failures = [
  ...malformedKeys.map(({ label, key }) => ({ label: label + " key", respond: () => malformedIssue(key) })),
  { label: "HTTP refusal", respond: () => ({ ok: false, status: 404 }) },
  { label: "transport exception", respond: () => { throw new Error(fields.summary); } },
  { label: "JSON parse error", respond: () => ({
    ok: true, status: 200, json: () => { throw new SyntaxError(fields.summary); },
  }) },
];

for (const { label, respond } of failures) {
  test(`An authorized save gets safe Jira feedback after a proposed issue returns ${label}`, async () => {
    const fixture = createForgeFixture({ requestJira(path, options, fallback) {
      return path.includes("/issue/DEMO-3?") ? respond() : fallback(path, options);
    } });
    const result = await fixture.call(save);
    assert.equal(fixture.writeAttempts, 0);
    assert.deepEqual(fixture.state, { revision: 0, items: [] });
    assert.ok(result.error?.trim());
    assert.doesNotMatch(JSON.stringify(result), /Private service diagnostic|not-a-Jira-key/iu);
    assert.ok(!("accessRefused" in result) || result.accessRefused !== true);
    assert.equal(result.saved, undefined);
  });
}

for (const { label, key } of malformedKeys) {
  test(`An original issue with ${label} key data cannot authorize removal`, async () => {
    const fixture = createForgeFixture({ requestJira(path, options, fallback) {
      return path.includes("/issue/DEMO-1?") ? malformedIssue(key) : fallback(path, options);
    } });
    fixture.state = { revision: 1, items: [{ ...draft, id: "decision", keys: ["DEMO-1"] }] };
    const original = structuredClone(fixture.state);
    const result = await fixture.call({ action: "remove", id: "decision", revision: 1 });
    assert.equal(fixture.writeAttempts, 0);
    assert.deepEqual(fixture.state, original);
    assert.ok(result.error?.trim());
    assert.equal("accessRefused" in result && result.accessRefused, true);
    assert.doesNotMatch(JSON.stringify(result), /Example decision|Explain the rollout|DEMO-1|Private service diagnostic/iu);
  });
}

test("A numeric lookup stores the Jira issue's valid moved key", async () => {
  const fixture = createForgeFixture({ requestJira(path, options, fallback) {
    return path.includes("/issue/24?") ? {
      ok: true, status: 200, json: () => ({ id: 24, key: "MOVED_TEAM-27", fields }),
    } : fallback(path, options);
  } });
  assert.equal((await fixture.call({ ...save, item: { ...draft, keys: "24" } })).saved, true);
  assert.equal(fixture.state.revision, 1);
  assert.deepEqual(fixture.state.items[0].keys, ["MOVED_TEAM-27"]);
  assert.equal(fixture.writeAttempts, 1);
});
