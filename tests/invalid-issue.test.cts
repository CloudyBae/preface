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

const malformedProjects = [
  { label: "a string in an array", id: ["12"] },
  { label: "a number in an array", id: [12] },
  { label: "a nested array", id: [["12"]] },
  { label: "a zero project ID", id: 0 },
  { label: "a project ID with a leading zero", id: "012" },
  { label: "an unsafe integer project ID", id: Number.MAX_SAFE_INTEGER + 1 },
  { label: "a missing project ID", id: undefined },
];

function lookupWithProject(id: unknown) {
  return createForgeFixture({ requestJira(path, options, fallback) {
    return path.includes("/issue/DEMO-3?") ? {
      ok: true,
      status: 200,
      json: () => ({ key: "DEMO-3", fields: { ...fields, project: { id } } }),
    } : fallback(path, options);
  } });
}

for (const { label, id } of malformedProjects) {
  test(`A Jira lookup with ${label} cannot authorize a proposed or original association`, async () => {
    const fixture = lookupWithProject(id);
    const proposed = await fixture.call(save);
    assert.ok(proposed.error?.trim());
    assert.notEqual("accessRefused" in proposed && proposed.accessRefused, true);
    assert.equal(proposed.saved, undefined);
    assert.doesNotMatch(JSON.stringify(proposed), /Private service diagnostic|DEMO-3/iu);
    assert.equal(fixture.writeAttempts, 0);
    assert.deepEqual(fixture.state, { revision: 0, items: [] });

    fixture.state = { revision: 1, items: [{ ...draft, id: "decision", keys: ["DEMO-3"] }] };
    const original = structuredClone(fixture.state);
    const removed = await fixture.call({ action: "remove", id: "decision", revision: 1 });
    assert.ok(removed.error?.trim());
    assert.equal("accessRefused" in removed && removed.accessRefused, true);
    assert.equal(removed.saved, undefined);
    assert.doesNotMatch(JSON.stringify(removed), /Example decision|Explain the rollout|DEMO-3|Private service diagnostic/iu);
    assert.equal(fixture.writeAttempts, 0);
    assert.deepEqual(fixture.state, original);
  });
}

test("A positive numeric project ID authorizes a same-project issue", async () => {
  const fixture = lookupWithProject(12);
  assert.equal((await fixture.call(save)).saved, true);
  assert.equal(fixture.writeAttempts, 1);
  assert.deepEqual(fixture.state.items[0].keys, ["DEMO-3"]);
});

function lookupWithIssueId(requested: string, issue: { id?: unknown; key: string }) {
  return createForgeFixture({ requestJira(path, options, fallback) {
    return path.includes(`/issue/${requested}?`) ? {
      ok: true, status: 200, json: () => ({ ...issue, fields }),
    } : fallback(path, options);
  } });
}

for (const { label, returned } of [
  { label: "different", returned: { id: "23" } },
  { label: "missing", returned: {} },
]) {
  test(`A ${label} issue ID rejects a numeric proposal without discarding the readable draft`, async () => {
    const fixture = lookupWithIssueId("21", { ...returned, key: "DEMO-2" });
    const initial = structuredClone(fixture.state);
    const result = await fixture.call({ ...save, item: { ...draft, keys: "21" } });
    assert.ok(result.error?.trim());
    assert.notEqual("accessRefused" in result && result.accessRefused, true);
    assert.equal(result.saved, undefined);
    assert.doesNotMatch(JSON.stringify(result), /DEMO-2|Private service diagnostic/iu);
    assert.equal(fixture.writeAttempts, 0);
    assert.deepEqual(fixture.state, initial);
  });

  test(`A created issue with a ${label} ID can be retried with its verified moved key`, async () => {
    const issue: { id?: string | number; key: string } = { ...returned, key: "DEMO-2" };
    const fixture = lookupWithIssueId("21", issue);
    fixture.state = { revision: 1, items: [{ ...draft, id: "decision", keys: [], workScope: "unlinked" }] };
    const initial = structuredClone(fixture.state);
    const confirm = { action: "linkCreated", id: "decision", revision: 1, issueIds: ["21"] };
    const result = await fixture.call(confirm);
    assert.ok(result.error?.trim());
    assert.equal("retryLink" in result && result.retryLink, true);
    assert.equal(result.saved, undefined);
    assert.doesNotMatch(JSON.stringify(result), /DEMO-2|Private service diagnostic/iu);
    assert.equal(fixture.writeAttempts, 0);
    assert.deepEqual(fixture.state, initial);

    issue.id = 21;
    issue.key = "MOVED_TEAM-27";
    assert.equal((await fixture.call(confirm)).saved, true);
    assert.equal(fixture.writeAttempts, 1);
    assert.equal(fixture.state.revision, 2);
    assert.deepEqual(fixture.state.items[0].keys, [issue.key]);
  });

  test(`An issue panel refuses to display context for a ${label} numeric issue ID`, async () => {
    const fixture = lookupWithIssueId("21", { ...returned, key: "DEMO-2" });
    fixture.state = { revision: 1, items: [{ ...draft, id: "decision", keys: ["DEMO-2"] }] };
    const initial = structuredClone(fixture.state);
    const result = await fixture.call({}, { id: "21" }, "engineer");
    assert.ok(result.error?.trim());
    assert.equal("accessRefused" in result && result.accessRefused, true);
    assert.equal(result.items, undefined);
    assert.doesNotMatch(JSON.stringify(result), /Example decision|Explain the rollout|DEMO-2|Private service diagnostic/iu);
    assert.equal(fixture.writeAttempts, 0);
    assert.deepEqual(fixture.state, initial);
  });
}

for (const { label, id } of [
  { label: "null", id: null },
  { label: "an array", id: ["24"] },
  { label: "a leading zero", id: "024" },
  { label: "an unsafe integer", id: Number.MAX_SAFE_INTEGER + 1 },
]) {
  test(`A key lookup refuses an issue whose supplied ID is ${label}`, async () => {
    const fixture = lookupWithIssueId("DEMO-3", { id, key: "DEMO-3" });
    const result = await fixture.call(save);
    assert.ok(result.error?.trim());
    assert.notEqual("accessRefused" in result && result.accessRefused, true);
    assert.equal(result.saved, undefined);
    assert.equal(fixture.writeAttempts, 0);
    assert.deepEqual(fixture.state, { revision: 0, items: [] });
  });
}
