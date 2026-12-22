const { test }: typeof import("node:test") = require("node:test");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const sample = {
  type: "Commitment",
  title: "Release API",
  why: "Allow validation",
  status: "Confirmed",
  keys: "demo-1",
  page: "55",
};
const { createForgeFixture }: import("./support/forge.cts").Tools = require("./support/forge.cts");
let fixture: ReturnType<typeof createForgeFixture>;
let call: typeof fixture.call;
test.beforeEach(() => {
  fixture = createForgeFixture();
  call = fixture.call;
});
async function entryFor(title: string, issue?: {id: string}) {
  const entry = (await call({}, issue)).items.find(item => item.title === title);
  assert.ok(entry);
  return entry;
}
async function assertDeniedUnchanged(target: ReturnType<typeof createForgeFixture>, payload: Record<string, unknown>, markers: string[], caller = "product") {
  const before = structuredClone(target.state);
  const attempts = target.writeAttempts;
  const result = await target.call(payload, undefined, caller);
  assert.ok(result.error);
  const raw = JSON.stringify(result);
  const protectedFields = before.items.flatMap(entry => [
    entry.id, entry.title, entry.why, entry.owner, entry.date, entry.page, entry.reviewed, ...entry.keys,
  ]);
  for (const value of [...protectedFields, ...markers]) {
    if (value !== undefined && value !== "") assert.ok(!raw.includes(String(value)), "Denied response disclosed protected data");
  }
  assert.deepEqual(target.state, before);
  assert.equal(target.writeAttempts, attempts);
}

for (const permission of ["BROWSE_PROJECTS", "ADMINISTER_PROJECTS"]) {
  test(`a malformed ${permission} grant gives no access beyond the verified permissions`, async () => {
    const target = createForgeFixture({
      requestJira: (path, options, fallback) => path.includes("/mypermissions")
        ? { ok: true, json: () => ({ permissions: {
          BROWSE_PROJECTS: { havePermission: true },
          ADMINISTER_PROJECTS: { havePermission: true },
          [permission]: { havePermission: "false" },
        } }) }
        : fallback(path, options),
    });
    await assertDeniedUnchanged(target, { action: "save", revision: 0, item: sample }, [sample.title]);
    const view = await target.call();
    if (permission === "BROWSE_PROJECTS") {
      assert.ok(view.error);
      assert.equal(view.items, undefined);
    } else {
      assert.deepEqual(view.items, []);
    }
  });
}

test("only authorized writes persist, and reviewing an obsolete page version leaves the warning pending", async () => {
  const save = { action: "save", revision: 0, item: sample };
  fixture.admin = false;
  assert.ok((await call(save)).error);
  assert.deepEqual((await call()).items, []);
  fixture.admin = true;
  assert.equal((await call(save)).saved, true);
  fixture.browse = false;
  const denied = await call();
  assert.ok(denied.error);
  assert.equal(denied.items, undefined);
  fixture.browse = true;
  assert.ok((await call({ ...save, item: { ...sample, title: "Stale draft" } })).error);
  assert.ok(!(await call()).items.some(item => item.title === "Stale draft"));
  const first = await entryFor(sample.title);
  assert.deepEqual(first.matches, ["DEMO-2"]);
  fixture.version = 12;
  assert.equal((await entryFor(sample.title, { id: "23" })).freshness, "Review needed");
  const review = { action: "review", id: first.id, revision: (await call()).revision, version: 12 };
  fixture.version = 13;
  assert.ok((await call(review)).error);
  assert.equal((await entryFor(sample.title)).reviewed, 11);
  assert.equal((await call({ ...review, version: 13 })).saved, true);
  assert.equal((await entryFor(sample.title)).freshness, "Reviewed");
  fixture.access = false;
  assert.deepEqual((await call()).items, []);
});

test("handler refuses engineer save, link, review and removal writes without changing state", async () => {
  fixture.version = 2681;
  assert.equal((await call({ action: "save", revision: 0, item: sample })).saved, true);
  const entry = fixture.state.items[0];
  const before = structuredClone(fixture.state);
  fixture.admin = true;
  fixture.version = 2682;
  const markers = ["DEMO-2", "Example", String(fixture.version)];
  await assertDeniedUnchanged(fixture, { action: "save", id: entry.id, revision: before.revision, item: { ...sample, title: "Engineer edit" } }, markers, "engineer");
  await assertDeniedUnchanged(fixture, { action: "linkCreated", id: entry.id, issueIds: ["23"], revision: before.revision }, markers, "engineer");
  await assertDeniedUnchanged(fixture, { action: "review", id: entry.id, revision: before.revision, version: fixture.version }, markers, "engineer");
  await assertDeniedUnchanged(fixture, { action: "remove", id: entry.id, revision: before.revision }, markers, "engineer");
});

test("writes refuse mutations after losing access to an old issue or page, including detachment", async () => {
  const linked = createForgeFixture({ requestJira(path, options, fallback) {
    if (path.includes("/issue/DEMO-1?")) return { ok: false, status: 404 };
    return fallback(path, options);
  } });
  const prior = { id: "stored-linked-commitment-48", revision: 4 };
  linked.version = 720;
  const linkedMarkers = ["DEMO-2", "Example"];
  linked.state = { revision: prior.revision, items: [{ ...sample, keys: ["DEMO-3", "DEMO-1"], id: prior.id, reviewed: 719 }] };
  await assertDeniedUnchanged(linked, { ...prior, action: "save", item: { ...sample, keys: "", workScope: "project", title: "Detached" } }, linkedMarkers);
  await assertDeniedUnchanged(linked, { ...prior, action: "linkCreated", issueIds: ["23"] }, linkedMarkers);
  await assertDeniedUnchanged(linked, { ...prior, action: "review", version: linked.version }, linkedMarkers);
  await assertDeniedUnchanged(linked, { ...prior, action: "remove" }, linkedMarkers);

  const paged = createForgeFixture();
  const id = "stored-page-commitment-83";
  const item = { ...sample, keys: "", page: "55", owner: "Mina Park", date: "2027-01-08" };
  const version = 847;
  paged.state = { revision: 8, items: [{ ...sample, keys: [], page: "", id }] };
  paged.version = null;
  const pageMarkers = [item.owner, item.date, item.page, "Example"];
  const attach = { action: "save", id, revision: 8, item };
  await assertDeniedUnchanged(paged, attach, pageMarkers);
  paged.version = version;
  assert.equal((await paged.call(attach)).saved, true);
  assert.equal(paged.state.items[0].reviewed, version);
  paged.version = null;
  const saved = { id, revision: 9 };
  await assertDeniedUnchanged(paged, { ...saved, action: "review", version }, pageMarkers);
  await assertDeniedUnchanged(paged, { ...saved, action: "save", item: { ...sample, page: "" } }, pageMarkers);
  await assertDeniedUnchanged(paged, { ...saved, action: "linkCreated", issueIds: ["23"] }, pageMarkers);
  await assertDeniedUnchanged(paged, { ...saved, action: "remove" }, pageMarkers);
});

test("cross-project issues are refused for link confirmation and replacement", async () => {
  let secondProject = "99";
  const crossProject = createForgeFixture({ requestJira(path, options, fallback) {
    if (path.includes("/issue/90?")) return { ok: true, json: () => ({
      id: "90", key: "DEMO-7", fields: { project: { id: secondProject }, summary: "Private commitment" },
    }) };
    if (path.includes("/issue/91?")) return { ok: true, json: () => ({
      id: "91", key: "DEMO-6", fields: { project: { id: "12" }, summary: "Authorized commitment" },
    }) };
    return fallback(path, options);
  } });
  const record = { ...sample, keys: [], page: "", id: "stored-cross-project-commitment-29", workScope: "unlinked" };
  crossProject.state = { revision: 3, items: [record] };
  const markers = ["DEMO-6", "DEMO-7", "Private commitment", "Authorized commitment"];
  await assertDeniedUnchanged(crossProject, { action: "linkCreated", id: record.id, issueIds: ["91", "90"], revision: 3 }, markers);
  await assertDeniedUnchanged(crossProject, { action: "save", id: record.id, revision: 3, item: { ...sample, keys: "90", page: "", workScope: "linked" } }, markers);

  secondProject = "12";
  assert.equal((await crossProject.call({ action: "linkCreated", id: record.id, issueIds: ["91", "90"], revision: 3 })).saved, true);
  assert.equal(crossProject.state.revision, 4);
  assert.deepEqual(crossProject.state.items[0].keys.toSorted(), ["DEMO-6", "DEMO-7"]);
  crossProject.state = { revision: 3, items: [record] };
  assert.equal((await crossProject.call({ action: "save", id: record.id, revision: 3, item: { ...sample, keys: "90", page: "", workScope: "linked" } })).saved, true);
  assert.equal(crossProject.state.revision, 4);
  assert.deepEqual(crossProject.state.items[0].keys, ["DEMO-7"]);
});

test("unlinked commitments stay out of ticket results until Product confirms the issue", async () => {
  const item = { ...sample, keys: "", workScope: "unlinked" };
  assert.equal((await call({ action: "save", revision: 0, item })).saved, true);
  const entry = await entryFor(item.title);
  const edited = { ...sample, keys: "", title: "Updated commitment" };
  assert.equal((await call({ action: "save", item: edited, id: entry.id, revision: (await call()).revision })).saved, true);
  assert.deepEqual((await entryFor(edited.title)).matches, []);
  assert.deepEqual((await call({}, { id: "23" })).items, []);
  const link = { action: "linkCreated", id: entry.id, issueIds: ["23"], revision: (await call()).revision };
  fixture.admin = false;
  assert.ok((await call(link)).error);
  fixture.admin = true;
  fixture.version = null;
  assert.ok((await call(link)).error);
  fixture.version = 11;
  assert.ok((await call({ ...link, revision: 0 })).error);
  assert.deepEqual((await call({}, { id: "23" })).items, []);
  assert.equal((await call(link)).saved, true);
  const confirmed = await call();
  assert.equal((await call(link)).saved, true);
  assert.equal((await call()).revision, confirmed.revision);
  assert.deepEqual((await entryFor(edited.title)).keys, ["DEMO-2"]);
  assert.equal((await entryFor(edited.title, { id: "23" })).origin, "Direct");
  assert.deepEqual((await call({}, { id: "DEMO-1" })).items, []);
});

test("confirming a new issue preserves a legacy project-wide entry", async () => {
  fixture.state = { revision: 7, items: [{ ...sample, keys: [], id: "objective" }] };
  assert.equal((await call({ action: "linkCreated", id: "objective", issueIds: ["23"], revision: 7 })).saved, true);
  assert.equal((await entryFor(sample.title, { id: "23" })).origin, "Project");
  assert.equal((await entryFor(sample.title, { id: "DEMO-1" })).origin, "Project");
});

test("confirming a created issue uses its originating project and rejects a foreign response", async () => {
  const foreign = createForgeFixture({ projectId: "42", requestJira(path, options, fallback) {
    if (path.includes("/issue/24?")) return { ok: true, status: 200, json: () => ({
      id: "24", key: "OTHER-3", fields: { project: { id: "99" }, summary: "Foreign issue", status: { name: "Open" } },
    }) };
    return fallback(path, options);
  } });
  const item = { ...sample, title: "Unlinked delivery", keys: "", page: "", workScope: "unlinked" };
  assert.equal((await foreign.call({ action: "save", revision: 0, item })).saved, true);
  const before = structuredClone(foreign.state);
  const rejected = await foreign.call({ action: "linkCreated", id: before.items[0].id, issueIds: ["24"], revision: before.revision });
  assert.ok(rejected.error);
  assert.deepEqual(foreign.state, before);
});

for (const failure of ["rejected", "malformed"] as const) {
  test(`a ${failure} Jira lookup preserves independent facts and suppresses unverified links`, async () => {
    const reader = createForgeFixture({ requestJira(path, options, fallback) {
      if (!path.includes("/search/jql")) return fallback(path, options);
      if (failure === "rejected") return { ok: false, status: 503 };
      return { ok: true, json: () => ({ issues: [{ key: "DEMO-1" }, { key: "DEMO-9" }, {}], isLast: true }) };
    } });
    reader.state = { revision: 2, items: [
      { ...sample, title: "Release window", why: "Keep validation on schedule.", keys: [], page: "", id: "independent" },
      { ...sample, title: "Private title", why: "Private constraint", keys: ["DEMO-1", "DEMO-9"], page: "", id: "withheld" },
    ] };
    const original = structuredClone(reader.state);
    const result = await reader.call({}, { id: "23" }, "engineer");
    assert.equal(result.associationStatus, "partial");
    assert.deepEqual(result.items.map(item => [item.id, item.why, item.keys]), [["independent", "Keep validation on schedule.", []]]);
    assert.doesNotMatch(JSON.stringify(result), /Private title|Private constraint|DEMO-9|withheld|503|Jira returned/);
    assert.deepEqual(reader.state, original);
  });
}

for (const [name, pagination, status, visible] of [
  ["invalid last-page flag", { isLast: "false" }, "partial", []],
  ["invalid continuation token", { nextPageToken: false }, "partial", []],
  ["contradictory page markers", { isLast: true, nextPageToken: "more" }, "partial", []],
  ["a continuation token", { nextPageToken: "continue" }, "partial", ["linked"]],
  ["a first page", { isLast: false, nextPageToken: "more" }, "partial", ["linked"]],
  ["a complete page", { isLast: true, nextPageToken: null }, "complete", ["linked"]],
] as const) {
  test(`Jira association visibility with ${name}`, async () => {
    const reader = createForgeFixture({ requestJira(path, options, fallback) {
      if (!path.includes("/search/jql")) return fallback(path, options);
      return { ok: true, json: () => ({ issues: [{ key: "DEMO-1" }], ...pagination }) };
    } });
    reader.state = { revision: 1, items: [
      { ...sample, keys: ["DEMO-1"], page: "", id: "linked" },
      { ...sample, title: "Other customer", keys: ["DEMO-1", "DEMO-9"], page: "", id: "mixed" },
    ] };
    const result = await reader.call({}, { id: "23" }, "engineer");
    assert.equal(result.associationStatus, status);
    assert.deepEqual(result.items.map(item => item.id), visible);
    assert.doesNotMatch(JSON.stringify(result), /Other customer|DEMO-9|mixed/);
  });
}
