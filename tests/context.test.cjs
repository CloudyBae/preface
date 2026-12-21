const test = require("node:test"),
  assert = require("node:assert/strict");
const { clean, relation, freshness } = require("../src/rules");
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
  assert.equal(relation({ keys: [] }, { key: "DEMO-3" }), "Project");
});
test("rejects non-HTTPS links, bad IDs and malformed keys", () => {
  for (const item of [
    { url: "javascript:alert(1)", page: "" },
    { page: "../x" },
    { keys: "X-1 OR project=BAD" },
  ])
    assert.throws(() => clean({ ...sample, ...item }));
});
test("missing version cannot imply fresh", () =>
  assert.equal(freshness(12, null), "Unavailable"));

function stub(name, exports) {
  const id = require.resolve(name);
  require.cache[id] = { id, filename: id, loaded: true, exports };
}
let state,
  admin = true,
  browse = true,
  version = 11,
  access = true;
const response = (value) => ({ ok: true, json: async () => value });
const ticket = {
  key: "DEMO-2",
  fields: {
    project: { id: "12" },
    parent: { key: "DEMO-1" },
    summary: "Validate",
    status: { name: "Open" },
  },
};
stub("@forge/kvs", {
  kvs: {
    get: async () => structuredClone(state),
    set: async (k, v) => {
      state = structuredClone(v);
    },
  },
});
stub("@forge/api", {
  route: (s, ...p) => String.raw(s, ...p),
  default: {
    asUser: () => ({
      requestJira: async (path, opts) => {
        if (path.includes("mypermissions"))
          return response({
            permissions: {
              BROWSE_PROJECTS: { havePermission: browse },
              ADMINISTER_PROJECTS: { havePermission: admin },
            },
          });
        if (path.includes("/search/"))
          return response({
            issues: opts.body.includes("openSprints")
              ? [ticket]
              : access
                ? [{ key: "DEMO-1" }, { key: "DEMO-2" }]
                : [],
          });
        return response(
          path.includes("DEMO-1") ? { ...ticket, key: "DEMO-1" } : ticket,
        );
      },
      requestConfluence: async () =>
        version
          ? response({ title: "Example", version: { number: version } })
          : { ok: false },
    }),
  },
});
const { handler } = require("../src/index");
const call = (payload = {}, issue) =>
  handler(
    {
      context: { extension: { project: { id: "12" }, issue } },
      call: { functionKey: "workspace", payload },
    },
    { principal: { accountId: "viewer" } },
  );
test("read/write and review flow with simulated Jira, Confluence and KVS", async () => {
  browse = false;
  assert.match((await call()).error, /access/);
  browse = true;
  const save = { action: "save", revision: 0, item: sample };
  admin = false;
  assert.match((await call(save)).error, /admin/);
  admin = true;
  assert.equal((await call(save)).saved, true);
  assert.match((await call(save)).error, /Refresh/);
  const first = (await call()).items[0];
  assert.equal(first.reviewed, 11);
  assert.deepEqual(first.matches, ["DEMO-2"]);
  version = 12;
  const next = (await call({}, { id: "23" })).items[0];
  assert.equal(next.origin, "From DEMO-1");
  assert.equal(next.freshness, "Review needed");
  const review = { action: "review", id: first.id, revision: 1, version: 12 };
  version = 13;
  assert.match((await call(review)).error, /changed/);
  assert.equal((await call({ ...review, version: 13 })).saved, true);
  assert.equal((await call()).items[0].freshness, "Reviewed");
  version = null;
  const redacted = (await call()).items[0];
  assert.equal(redacted.restricted, true);
  assert.equal(redacted.page, undefined);
  assert.notEqual(redacted.why, sample.why);
  access = false;
  assert.deepEqual((await call()).items, []);
});

test("unlinked commitments stay out of ticket results until Product confirms the issue", async () => {
  state = undefined;
  admin = true;
  version = 11;
  access = true;
  const item = { ...sample, keys: "", workScope: "unlinked" };
  assert.throws(() => clean({ ...item, keys: "DEMO-1" }));
  assert.throws(() => clean({ ...item, workScope: "linked" }));
  assert.throws(() => clean({ ...item, keys: "," }));
  assert.equal((await call({ action: "save", revision: 0, item })).saved, true);
  const [entry] = (await call()).items;
  const legacyEdit = { ...sample, keys: "", title: "Updated commitment" };
  assert.equal((await call({ action: "save", item: legacyEdit, id: entry.id, revision: 1 })).saved, true);
  assert.equal(state.items[0].workScope, "unlinked");
  assert.deepEqual(entry.matches, []);
  assert.deepEqual((await call({}, { id: "23" })).items, []);
  const link = { action: "linkCreated", id: entry.id, issueIds: ["23"], revision: 2 };
  admin = false;
  assert.match((await call(link)).error, /admin/);
  admin = true;
  version = null;
  assert.match((await call(link)).error, /unavailable/);
  version = 11;
  assert.match((await call({ ...link, revision: 0 })).error, /Refresh/);
  assert.equal(state.revision, 2);
  assert.equal((await call(link)).saved, true);
  assert.equal((await call(link)).saved, true);
  assert.equal(state.revision, 3);
  assert.equal(state.items[0].workScope, "linked");
  assert.deepEqual(state.items[0].keys, ["DEMO-2"]);
  assert.equal((await call({}, { id: "23" })).items[0].origin, "Direct");
  assert.deepEqual((await call({}, { id: "DEMO-1" })).items, []);
});

test("confirming a new issue preserves a legacy project-wide entry", async () => {
  state = { revision: 7, items: [{ ...sample, keys: [], id: "objective" }] };
  assert.equal((await call({ action: "linkCreated", id: "objective", issueIds: ["23"], revision: 7 })).saved, true);
  assert.equal(state.revision, 7);
  assert.deepEqual(state.items[0].keys, []);
  assert.equal((await call({}, { id: "23" })).items[0].origin, "Project");
});
