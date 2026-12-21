type Entry = { id: string; title: string; owner?: string; keys: string[]; type: string; workScope?: string; reviewed?: number; why: string; status: string; date?: string; page?: string };
type State = {revision: number; items: Entry[]};
type RequestOptions = {body: string};
type Response = {ok: boolean; status?: number; json?: () => unknown};
type Jira = (path: string, options: RequestOptions) => Response;
type Override = (path: string, options: RequestOptions, fallback: Jira) => Response;
type View = {sourceStatus: "complete" | "partial"; associationStatus: "complete" | "partial"; revision: number; items: (Entry & {matches: string[]; origin: string; source?: {title: string}; restricted?: boolean; url?: string; freshness?: string})[]; notice: string; sprint: {key: string}[]};
type Mutation = {saved?: boolean; error?: string};
type Call = {
  (payload?: {action?: never}, issue?: {id: string}, role?: string): Promise<View & Mutation>;
  (payload: Record<string, unknown>, issue?: {id: string}, role?: string): Promise<Mutation>;
};
export type ForgeFixture = {state: State; admin: boolean; browse: boolean; access: boolean; version: number | null; sourceFailure: "none" | "throw" | "server" | "malformed"; failNextWrite?: "before" | "after"; call: Call};
export type Tools = {createForgeFixture: typeof createForgeFixture};
const { AsyncLocalStorage }: typeof import("node:async_hooks") = require("node:async_hooks");

const ok = (value: unknown) => ({ ok: true, status: 200, json: () => structuredClone(value) });

function createForgeFixture(overrides: {requestJira?: Override; project?: boolean; sprintKeys?: string[]} = {}) {
  const caller = new AsyncLocalStorage<string>();
  let stored: State | undefined;
  const fixture: ForgeFixture = { call: () => { throw new Error("Fixture not initialized"); }, get state() { return stored ?? {revision: 0, items: []}; },
    set state(next: State) { stored = next; }, admin: true, browse: true, access: true, version: 11, sourceFailure: "none" };
  const tickets = [
    { id: "21", key: "DEMO-1", parent: "", summary: "Epic" },
    { id: "23", key: "DEMO-2", parent: "DEMO-1", summary: "Validate" },
    { id: "24", key: "DEMO-3", parent: "DEMO-1", summary: "Ship" },
    { id: "25", key: "DEMO-4", parent: "DEMO-2", summary: "Follow-up" },
    { id: "26", key: "DEMO-5", parent: "", summary: "Logging" },
  ].map(({ id, key, parent, summary }) => ({ id, key, fields: {
    project: { id: "12" }, parent: parent ? { key: parent } : undefined,
    summary, status: { name: "Open" },
  } }));
  const byId = (id: string) => tickets.find((ticket) => ticket.id === id || ticket.key === id);
  function requestJira(path: string, options: RequestOptions) {
    if (path.includes("/mypermissions")) {
      return ok({ permissions: {
        BROWSE_PROJECTS: { havePermission: fixture.browse },
        ADMINISTER_PROJECTS: { havePermission: fixture.admin && caller.getStore() === "product" },
      } });
    }
    if (path.includes("/search/jql")) {
      if (JSON.parse(options.body).jql.includes("openSprints")) {
        const active = overrides.sprintKeys;
        return ok({ issues: active ? tickets.filter((issue) => active.includes(issue.key)) : overrides.project ? tickets : tickets.slice(1, 2) });
      }
      return ok({ issues: fixture.access ? (overrides.project ? tickets : [tickets[1], { key: "DEMO-1" }]) : [] });
    }
    const issueId = path.match(/\/issue\/([^?]+)\?/)?.[1];
    if (issueId) {
      const ticket = byId(issueId);
      return ticket ? ok({ key: ticket.key, fields: ticket.fields }) : { ok: false, status: 404 };
    }
    throw new Error("Unexpected test Jira request: " + path);
  }
  const kvs = {
    get(key: string) {
      if (key !== "brief:12") throw new Error("Unexpected storage key: " + key);
      return structuredClone(stored);
    },
    set(key: string, value: State) {
      if (key !== "brief:12") throw new Error("Unexpected storage key: " + key);
      if (fixture.failNextWrite === "before") {
        fixture.failNextWrite = undefined;
        throw new Error("simulated storage response failure");
      }
      fixture.state = structuredClone(value);
      if (fixture.failNextWrite === "after") {
        fixture.failNextWrite = undefined;
        throw new Error("simulated storage response failure");
      }
    },
  };
  const api = { asUser: () => ({
    requestJira: overrides.requestJira ? (path: string, options: RequestOptions) => overrides.requestJira?.(path, options, requestJira) : requestJira,
    requestConfluence(path: string) {
      if (path !== "/wiki/api/v2/pages/55") throw new Error("Unexpected test Confluence request: " + path);
      if (fixture.sourceFailure === "throw") throw new Error("temporary outage");
      if (fixture.sourceFailure === "server") return { ok: false, status: 503 };
      if (fixture.sourceFailure === "malformed") return { ok: true, status: 200, json: () => ({ title: "Example", version: {} }) };
      return fixture.version ? ok({ title: "Example", version: { number: fixture.version } }) : { ok: false, status: 403 };
    },
  }) };
  const NodeModule: typeof import("node:module") = require("node:module");
  const injected = new Map<string, unknown>([
    [require.resolve("@forge/kvs"), { kvs }],
    [require.resolve("@forge/api"), { route: (parts: TemplateStringsArray, ...values: unknown[]) => String.raw(parts, ...values), default: api }],
  ]);
  const entry = require.resolve("../../src/index.ts");
  const original = new Map([entry, ...injected.keys()].map((id) => [id, require.cache[id]]));
  try {
    for (const [id, exports] of injected) require.cache[id] = Object.assign(new NodeModule(id), { filename: id, loaded: true, exports });
    delete require.cache[entry];
    const { handler } = require(entry);
    fixture.call = (payload = {}, issue?: {id: string}, role = "product") => caller.run(role, () => handler({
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
