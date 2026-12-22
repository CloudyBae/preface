const { test }: typeof import("node:test") = require("node:test");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { createForgeFixture }: import("./support/forge.cts").Tools = require("./support/forge.cts");
const trusted = { principal: { accountId: "viewer-17" }, installation: { ari: { installationId: "installation-12" } } };
const record = {
  id: "commitment-1",
  type: "Commitment",
  title: "Validate the release",
  why: "The customer needs time to verify the release before onboarding.",
  status: "Confirmed",
  keys: ["DEMO-2"],
  owner: "Riley Chen",
  date: "2027-01-08",
  page: "55",
  reviewed: 10,
};

function populatedFixture() {
  const fixture = createForgeFixture();
  fixture.admin = false;
  fixture.state = { revision: 4, items: [record, { ...record, id: "private-2", title: "Private deployment limit", why: "Do not expose this unsupported customer constraint.", keys: ["DEMO-2", "DEMO-9"] }] };
  return fixture;
}

function assertReadOnly(operations: import("./support/forge.cts").ForgeFixture["operations"]) {
  const users = operations.filter(operation => operation.kind === "as-user");
  assert.ok(users.length);
  assert.ok(users.every(operation => operation.asUserArgumentCount === 0 && operation.accountId === trusted.principal.accountId));
  for (const operation of operations) {
    if (operation.kind === "as-user" || operation.kind === "storage-get") continue;
    if (operation.kind === "jira" && operation.method === "POST") {
      assert.equal(operation.path?.split("?")[0], "/rest/api/3/search/jql");
      continue;
    }
    assert.ok(operation.kind === "jira" || operation.kind === "confluence");
    assert.equal(operation.method, "GET");
  }
}

test("the action returns authorized issue context for a non-admin and leaves complete state unchanged on repeated reads", async () => {
  const fixture = populatedFixture();
  const before = structuredClone(fixture.state);
  const first = await fixture.action({ issue_key: "DEMO-2" }, trusted);
  const afterFirst = structuredClone(fixture.state);
  const second = await fixture.action({ issue_key: "DEMO-2" }, trusted);
  assert.deepEqual(first, {
    issue_key: "DEMO-2",
    lookup: "ok",
    entries: [{
      type: "Commitment",
      title: "Validate the release",
      why: "The customer needs time to verify the release before onboarding.",
      status: "Confirmed",
      origin: "direct",
      owner: "Riley Chen",
      date: "2027-01-08",
      source: { kind: "confluence", page_id: "55", title: "Example", reviewed_version: 10, current_version: 11, review_state: "review_needed" },
    }],
  });
  assert.deepEqual(second, first);
  assert.deepEqual(afterFirst, before);
  assert.deepEqual(fixture.state, before);
  assert.doesNotMatch(JSON.stringify(first), /Private deployment limit|unsupported customer constraint|DEMO-9|private-2/);
  assertReadOnly(fixture.operations);
});

async function assertUnverifiedRead(reviewed: number | undefined) {
  const fixture = populatedFixture();
  fixture.state = structuredClone(fixture.state);
  const item = fixture.state.items[0];
  if (reviewed === undefined) delete item.reviewed;
  else item.reviewed = reviewed;
  const before = structuredClone(fixture.state);
  const result = await fixture.action({ issue_key: "DEMO-2" }, trusted);
  assert.ok(result !== null && typeof result === "object");
  assert.equal(Reflect.get(result, "lookup"), "ok");
  const entries = Reflect.get(result, "entries");
  assert.ok(Array.isArray(entries));
  assert.ok(entries[0] !== null && typeof entries[0] === "object");
  assert.deepEqual(Reflect.get(entries[0], "source"), {
    kind: "confluence",
    page_id: "55",
    title: "Example",
    current_version: 11,
    review_state: "unverified",
  });
  assert.deepEqual(fixture.state, before);
  assertReadOnly(fixture.operations);
}

test("the action omits malformed reviewed baselines from unverified source freshness", async () => {
  await Promise.all([undefined, 0, -1, 1.5].map(assertUnverifiedRead));
});

test("repeated partial source reads suppress context without changing complete state", async () => {
  const fixture = populatedFixture();
  fixture.sourceFailure = "server";
  const before = structuredClone(fixture.state);
  const first = await fixture.action({ issue_key: "DEMO-2" }, trusted);
  const afterFirst = structuredClone(fixture.state);
  const second = await fixture.action({ issue_key: "DEMO-2" }, trusted);
  assert.deepEqual(first, { issue_key: "DEMO-2", lookup: "partial", entries: [] });
  assert.deepEqual(second, first);
  assert.deepEqual(afterFirst, before);
  assert.deepEqual(fixture.state, before);
  assertReadOnly(fixture.operations);
});

test("repeated denied issue lookups return the same safe result without changing complete state", async () => {
  const fixture = createForgeFixture({ requestJira(path, options, fallback) {
    if (path.includes("/issue/DEMO-9?")) return { ok: false, status: 404 };
    return fallback(path, options);
  } });
  fixture.admin = false;
  fixture.state = { revision: 4, items: [record] };
  const before = structuredClone(fixture.state);
  const first = await fixture.action({ issue_key: "DEMO-9" }, trusted);
  const afterFirst = structuredClone(fixture.state);
  const second = await fixture.action({ issue_key: "DEMO-9" }, trusted);
  assert.deepEqual(first, { lookup: "unavailable", entries: [] });
  assert.ok(!fixture.operations.some(operation => operation.kind === "storage-get"));
  assert.deepEqual(second, first);
  assert.deepEqual(afterFirst, before);
  assert.deepEqual(fixture.state, before);
  assertReadOnly(fixture.operations);
});

test("missing caller or mismatched installation is rejected before provider or storage access", async () => {
  const fixture = populatedFixture();
  const contexts = [
    { installation: trusted.installation },
    { ...trusted, principal: { accountId: " " } },
    { principal: trusted.principal },
    { ...trusted, installation: { ari: { installationId: "other-installation" } } },
  ];
  const results = await Promise.all(contexts.map(context => fixture.action({ issue_key: "DEMO-2" }, context)));
  for (const result of results) assert.deepEqual(result, { lookup: "unavailable", entries: [] });
  assert.deepEqual(fixture.operations, []);
});

test("a different issue returned by Jira cannot supply another key's business facts", async () => {
  const fixture = createForgeFixture({ requestJira(path, options, fallback) {
    return fallback(path.replace("/issue/DEMO-7?", "/issue/DEMO-2?"), options);
  } });
  fixture.state = { revision: 4, items: [record] };
  const result = await fixture.action({ issue_key: "DEMO-7" }, trusted);
  assert.deepEqual(result, { lookup: "unavailable", entries: [] });
  assert.ok(!fixture.operations.some(operation => operation.kind === "storage-get" || operation.kind === "confluence"));
  assertReadOnly(fixture.operations);
});

test("a readable issue without project browse permission is denied before storage access", async () => {
  const fixture = populatedFixture();
  fixture.browse = false;
  const result = await fixture.action({ issue_key: "DEMO-2" }, trusted);
  assert.deepEqual(result, { lookup: "unavailable", entries: [] });
  assert.ok(!fixture.operations.some(operation => operation.kind === "storage-get"));
  assertReadOnly(fixture.operations);
});

test("an account identifier supplied in the payload cannot grant a lookup", async () => {
  const fixture = populatedFixture();
  const result = await fixture.action({ issue_key: "DEMO-2", accountId: "product" }, trusted);
  assert.deepEqual(result, { lookup: "unavailable", entries: [] });
  assert.deepEqual(fixture.operations, []);
});

test("source version changes stay pending across engineer reads until Product acknowledges the current version", async () => {
  const fixture = populatedFixture();
  fixture.version = 10;
  const baseline = structuredClone(fixture.state);
  const expected = {
    issue_key: "DEMO-2",
    lookup: "ok",
    entries: [{
      type: "Commitment",
      title: "Validate the release",
      why: "The customer needs time to verify the release before onboarding.",
      status: "Confirmed",
      origin: "direct",
      owner: "Riley Chen",
      date: "2027-01-08",
      source: { kind: "confluence", page_id: "55", title: "Example", reviewed_version: 10, current_version: 12, review_state: "review_needed" },
    }],
  };
  async function read(state = baseline) {
    const start = fixture.operations.length;
    const result = await fixture.action({ issue_key: "DEMO-2" }, trusted);
    assertReadOnly(fixture.operations.slice(start));
    assert.deepEqual(fixture.state, state);
    return result;
  }
  const visible = expected.entries[0];
  const reviewed = { ...visible.source, current_version: 10, review_state: "reviewed" };
  assert.deepEqual(await read(), { ...expected, entries: [{ ...visible, source: reviewed }] });
  fixture.version = 12;
  assert.deepEqual(await read(), expected);
  assert.deepEqual(await read(), expected);

  fixture.admin = true;
  const stale = await fixture.call({ action: "review", id: "commitment-1", revision: baseline.revision, version: 11 });
  assert.ok(stale.error);
  assert.deepEqual(fixture.state, baseline);

  const acknowledged = await fixture.call({ action: "review", id: "commitment-1", revision: baseline.revision, version: 12 });
  assert.equal(acknowledged.saved, true);
  const saved = {
    revision: baseline.revision + 1,
    items: [{ ...record, reviewed: 12 }, baseline.items[1]],
  };
  assert.deepEqual(fixture.state, saved);
  const current = await read(saved);
  assert.deepEqual(current, {
    ...expected,
    entries: [{ ...visible, source: { ...visible.source, reviewed_version: 12, review_state: "reviewed" } }],
  });
});
