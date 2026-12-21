const { test }: typeof import("node:test") = require("node:test");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { createForgeFixture }: import("./support/forge.cts").Tools = require("./support/forge.cts");
const trusted = { principal: { accountId: "viewer-17" }, installation: { ari: { installationId: "installation-12" } } };
const jiraFact = {
  id: "commitment-jira",
  type: "Requirement",
  title: "Keep the release window",
  why: "The team needs the agreed validation window.",
  status: "Confirmed",
  keys: ["DEMO-2"],
};
const projectFact = {
  id: "commitment-project",
  type: "Objective",
  title: "Protect the migration window",
  why: "The team needs room to validate the migration.",
  status: "Confirmed",
  keys: [],
  workScope: "project",
};

test("the action distinguishes a successful empty result from unavailable Jira", async () => {
  const fixture = createForgeFixture();
  fixture.state = { revision: 3, items: [] };
  assert.deepEqual(await fixture.action({ issue_key: "DEMO-2" }, trusted), {
    issue_key: "DEMO-2",
    lookup: "ok",
    entries: [],
  });
  assert.ok(fixture.operations.some(operation => operation.kind === "jira" && operation.path?.includes("mypermissions")));
  assert.ok(fixture.operations.some(operation => operation.kind === "storage-get"));

  const outage = createForgeFixture({ requestJira() { throw new Error("synthetic Jira outage"); } });
  assert.deepEqual(await outage.action({ issue_key: "DEMO-2" }, trusted), { lookup: "unavailable", entries: [] });
  assert.ok(outage.operations.some(operation => operation.kind === "jira"));
});

test("a project background fact is returned with its project origin", async () => {
  const fixture = createForgeFixture();
  fixture.state = { revision: 4, items: [projectFact] };
  assert.deepEqual(await fixture.action({ issue_key: "DEMO-2" }, trusted), {
    issue_key: "DEMO-2",
    lookup: "ok",
    entries: [{
      type: "Objective",
      title: "Protect the migration window",
      why: "The team needs room to validate the migration.",
      status: "Confirmed",
      origin: "project",
    }],
  });
});

test("a failed page read reports partial and retains an unrelated Jira-only direct fact", async () => {
  const fixture = createForgeFixture();
  fixture.state = { revision: 5, items: [
    jiraFact,
    { ...jiraFact, id: "page-bound", title: "Restricted page marker", why: "Restricted page rationale marker.", page: "55", reviewed: 10 },
  ] };
  const before = structuredClone(fixture.state);
  const read = () => fixture.action({ issue_key: "DEMO-2" }, trusted);
  const available = await read();
  assert.match(JSON.stringify(available), /Restricted page rationale marker/);
  fixture.sourceFailure = "server";
  const result = await read();
  assert.deepEqual(result, {
    issue_key: "DEMO-2",
    lookup: "partial",
    entries: [{
      type: "Requirement",
      title: "Keep the release window",
      why: "The team needs the agreed validation window.",
      status: "Confirmed",
      origin: "direct",
    }],
  });
  assert.ok(fixture.operations.some(operation => operation.kind === "confluence"));
  fixture.sourceFailure = "none";
  assert.deepEqual(await read(), available);
  assert.deepEqual(fixture.state, before);
  assert.ok(fixture.operations.every(operation => operation.kind !== "storage-set"));
});

test("a rejected association search retains project background and omits unchecked associations", async () => {
  let reject = true;
  const fixture = createForgeFixture({ requestJira(path, options, fallback) {
    if (reject && path.includes("/search/jql")) return { ok: false, status: 503 };
    return fallback(path, options);
  } });
  fixture.state = { revision: 6, items: [projectFact, { ...jiraFact, id: "unchecked", title: "Unchecked direct marker" }] };
  assert.deepEqual(await fixture.action({ issue_key: "DEMO-2" }, trusted), {
    issue_key: "DEMO-2",
    lookup: "partial",
    entries: [{
      type: "Objective",
      title: "Protect the migration window",
      why: "The team needs room to validate the migration.",
      status: "Confirmed",
      origin: "project",
    }],
  });
  assert.ok(fixture.operations.some(operation => operation.kind === "jira" && operation.status === 503));
  reject = false;
  const restored = await fixture.action({ issue_key: "DEMO-2" }, trusted);
  assert.match(JSON.stringify(restored), /Unchecked direct marker/);
  assert.ok(fixture.operations.every(operation => operation.kind !== "storage-set"));
});

test("a storage read outage follows permitted Jira reads, emits no error details, and recovers on the same ticket", async () => {
  const storage = failingStorage();
  const fixture = createForgeFixture({ sharedStorage: storage.stored });
  fixture.state = { revision: 7, items: [jiraFact] };
  const before = structuredClone(fixture.state);
  const positiveBefore = await fixture.action({ issue_key: "DEMO-2" }, trusted);
  assert.deepEqual(positiveBefore, {
    issue_key: "DEMO-2",
    lookup: "ok",
    entries: [{
      type: "Requirement",
      title: "Keep the release window",
      why: "The team needs the agreed validation window.",
      status: "Confirmed",
      origin: "direct",
    }],
  });
  storage.fail(true);
  const start = fixture.operations.length;
  const failed = await fixture.action({ issue_key: "DEMO-2" }, trusted);
  const failureOperations = fixture.operations.slice(start);
  assert.deepEqual(failed, { lookup: "unavailable", entries: [] });
  const permission = failureOperations.findIndex(operation => operation.kind === "jira" && operation.path?.includes("mypermissions") && operation.status === 200);
  assert.ok(permission >= 0);
  assert.ok(failureOperations.findIndex(operation => operation.kind === "storage-get") > permission);
  assert.ok(storage.failed());
  storage.fail(false);
  assert.deepEqual(fixture.state, before);
  const positiveAfter = await fixture.action({ issue_key: "DEMO-2" }, trusted);
  assert.deepEqual(positiveAfter, positiveBefore);
  assert.ok(fixture.operations.every(operation => operation.kind !== "storage-set"));
  assert.deepEqual(fixture.state, before);
});

function failingStorage() {
  let shouldFail = false, failed = false;
  const stored = new Map<string, import("./support/forge.cts").ForgeFixture["state"]>();
  const get = stored.get.bind(stored);
  stored.get = (key: string) => {
    if (shouldFail) {
      failed = true;
      throw new Error("storage marker must not escape");
    }
    return get(key);
  };
  return { stored, fail(value: boolean) { shouldFail = value; }, failed: () => failed };
}
