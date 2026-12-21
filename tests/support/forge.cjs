const { AsyncLocalStorage } = require("node:async_hooks");

const ok = (value) => ({ ok: true, status: 200, json: () => structuredClone(value) });

function createForgeFixture(overrides = {}) {
  const caller = new AsyncLocalStorage();
  const fixture = { state: undefined, browse: true, access: true, version: 11 };
  const ticket = {
    key: "DEMO-2",
    fields: {
      project: { id: "12" },
      parent: { key: "DEMO-1" },
      summary: "Validate",
      status: { name: "Open" },
    },
  };
  function requestJira(path, options) {
    if (path.includes("/mypermissions")) {
      return ok({ permissions: {
        BROWSE_PROJECTS: { havePermission: fixture.browse },
        ADMINISTER_PROJECTS: { havePermission: caller.getStore() === "product" },
      } });
    }
    if (path.includes("/search/jql")) {
      if (JSON.parse(options.body).jql.includes("openSprints")) return ok({ issues: [ticket] });
      return ok({ issues: fixture.access ? [ticket, { key: "DEMO-1" }] : [] });
    }
    if (/\/issue\/(?:23|DEMO-2)\?/.test(path)) return ok(ticket);
    if (path.includes("/issue/DEMO-1?")) return ok({ ...ticket, key: "DEMO-1", fields: { ...ticket.fields, parent: null } });
    throw new Error("Unexpected test Jira request: " + path);
  }
  const kvs = {
    get(key) {
      if (key !== "brief:12") throw new Error("Unexpected storage key: " + key);
      return structuredClone(fixture.state);
    },
    set(key, value) {
      if (key !== "brief:12") throw new Error("Unexpected storage key: " + key);
      fixture.state = structuredClone(value);
    },
  };
  const api = { asUser: () => ({
    requestJira: overrides.requestJira ? (path, options) => overrides.requestJira(path, options, requestJira) : requestJira,
    requestConfluence(path) {
      if (path !== "/wiki/api/v2/pages/55") throw new Error("Unexpected test Confluence request: " + path);
      return fixture.version ? ok({ title: "Example", version: { number: fixture.version } }) : { ok: false, status: 403 };
    },
  }) };
  const injected = new Map([
    [require.resolve("@forge/kvs"), { kvs }],
    [require.resolve("@forge/api"), { route: (parts, ...values) => String.raw(parts, ...values), default: api }],
  ]);
  const entry = require.resolve("../../src/index");
  const original = new Map([entry, ...injected.keys()].map((id) => [id, require.cache[id]]));
  try {
    for (const [id, exports] of injected) require.cache[id] = { id, filename: id, loaded: true, exports };
    delete require.cache[entry];
    const { handler } = require(entry);
    fixture.call = (payload = {}, issue, role = "product") => caller.run(role, () => handler({
      context: { extension: { project: { id: "12" }, issue } },
      call: { functionKey: "workspace", payload },
    }, { principal: { accountId: role } }));
  } finally {
    for (const [id, previous] of original) {
      if (previous) require.cache[id] = previous;
      else delete require.cache[id];
    }
  }
  return fixture;
}

module.exports = { createForgeFixture };
