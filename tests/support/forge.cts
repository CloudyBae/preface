type Entry = { id: string; title: string; owner?: string; keys: string[]; type: string; workScope?: string; reviewed?: number; why: string; status: string; date?: string; page?: string };
type State = {revision: number; items: Entry[]};
type RequestOptions = {body: string; method?: string};
type Response = {ok: boolean; status?: number; json?: () => unknown};
type Jira = (path: string, options: RequestOptions) => Response;
type Override = (path: string, options: RequestOptions, fallback: Jira) => Response;
type View = {sourceStatus: "complete" | "partial"; associationStatus: "complete" | "partial"; revision: number; items: (Entry & {matches: string[]; origin: string; source?: {title: string}; restricted?: boolean; url?: string; freshness?: string})[]; notice: string; sprint: {key: string}[]};
type Mutation = {saved?: boolean; error?: string};
type ActionContext = {principal?: {accountId?: string}; installation?: {ari?: {installationId?: string}}};
type Operation = {kind: string; path?: string; method?: string; status?: number; accountId?: string; asUserArgumentCount?: number};
type Call = {
  (payload?: {action?: never}, issue?: {id: string}, role?: string): Promise<View & Mutation>;
  (payload: Record<string, unknown>, issue?: {id: string}, role?: string): Promise<Mutation>;
};
export type ForgeFixture = {state: State; admin: boolean; browse: boolean; access: boolean; version: number | null; sourceFailure: "none" | "throw" | "server" | "malformed"; failNextWrite?: "before" | "after"; operations: Operation[]; readonly writeAttempts: number; appRead: (path: string) => Response; appReadPage: (id: string) => Response; call: Call; action: (payload: unknown, context?: ActionContext) => Promise<unknown>};
export type Tools = {createForgeFixture: typeof createForgeFixture; matchesAssociation: typeof matchesAssociation};
const { AsyncLocalStorage }: typeof import("node:async_hooks") = require("node:async_hooks");

const ok = (value: unknown) => ({ ok: true, status: 200, json: () => structuredClone(value) });

function projectId(jql: string) {
  return jql.match(/\bproject\s*=\s*"?(\d+)"?/i)?.[1];
}

function matchesAssociation(jql: string) {
  const project = projectId(jql);
  const keys = jql.match(/\bkey\s+in\s*\(([^)]+)\)/i)?.[1].split(",").map(key => key.trim().replaceAll('"', ""));
  if (!project || !keys) throw new Error("Expected a project and issue keys");
  return (issue: { key: string; fields: { project: { id: string } } }) =>
    issue.fields.project.id === project && keys.includes(issue.key);
}

interface FixtureOptions {
  requestJira?: Override;
  requestConfluence?: (path: string, fallback: (path: string) => Response) => Response;
  sprintKeys?: string[] | string[][];
  projectId?: string;
  installationId?: string;
  sharedStorage?: Map<string, State>;
  extraIssues?: { id: string; key: string; projectId: string }[];
  permissions?: Record<string, { browse: boolean; admin?: boolean }>;
  missingConsent?: Set<string>;
  pageAccess?: Record<string, boolean>;
}

function createForgeFixture(overrides: FixtureOptions = {}) {
  const project = overrides.projectId ?? "12";
  const caller = new AsyncLocalStorage<string>();
  const installationId = overrides.installationId ?? "installation-12";
  const stored = overrides.sharedStorage ?? new Map<string, State>();
  const operations: Operation[] = [];
  const fixture: ForgeFixture = { operations, appRead: () => { throw new Error("App fixture not initialized"); }, appReadPage: () => { throw new Error("App fixture not initialized"); }, action: async () => { throw new Error("Action fixture not initialized"); }, call: () => { throw new Error("Fixture not initialized"); }, get state() { return stored.get(`${installationId}:brief:${project}`) ?? {revision: 0, items: []}; },
    set state(next: State) { stored.set(`${installationId}:brief:${project}`, next); },
    get writeAttempts() { return operations.filter(operation => operation.kind === "storage-set").length; },
    admin: true, browse: true, access: true, version: 11, sourceFailure: "none" };
  const tickets = [
    { id: "21", key: "DEMO-1", parent: "", summary: "Epic" },
    { id: "23", key: "DEMO-2", parent: "DEMO-1", summary: "Validate" },
    { id: "24", key: "DEMO-3", parent: "DEMO-1", summary: "Ship" },
    { id: "26", key: "DEMO-5", parent: "", summary: "Logging" },
  ].map(({ id, key, parent, summary }) => ({ id, key, fields: {
    project: { id: project }, parent: parent ? { key: parent } : undefined,
    summary, status: { name: "Open" },
  } }));
  for (const { id, key, projectId: issueProject } of overrides.extraIssues ?? []) {
    tickets.push({ id, key, fields: { project: { id: issueProject }, summary: key, parent: undefined, status: { name: "Open" } } });
  }
  const byId = (id: string) => tickets.find((ticket) => ticket.id === id || ticket.key === id);
  function requestJira(path: string, options: RequestOptions) {
    if (path.includes("/mypermissions")) {
      const requestedProject = new URLSearchParams(path.split("?")[1]).get("projectId") ?? "";
      const permission = overrides.permissions?.[`${installationId}:${caller.getStore()}:${requestedProject}`];
      return ok({ permissions: {
        BROWSE_PROJECTS: { havePermission: permission?.browse ?? (overrides.permissions ? false : fixture.browse) },
        ADMINISTER_PROJECTS: { havePermission: permission?.admin ?? (!overrides.permissions && fixture.admin && caller.getStore() === "product") },
        CREATE_ISSUES: { havePermission: true },
      } });
    }
    if (path.includes("/search/jql")) {
      const { jql, maxResults = 50 }: { jql: string; maxResults?: number } = JSON.parse(options.body);
      if (/\bopenSprints\b/i.test(jql)) {
        const filters = jql.replace(/\s+order\s+by\s+key(?:\s+(?:asc|desc))?\s*$/i, "").trim().split(/\s+and\s+/i);
        if (filters.length !== 2 || !filters.some(term => /^project\s*=\s*(?:\d+|"\d+")$/i.test(term)) ||
            !filters.some(term => /^sprint\s+in\s+openSprints\s*\(\s*\)$/i.test(term)))
          throw new Error("Expected only a project and membership in open sprints");
        const active = overrides.sprintKeys?.flat() ?? ["DEMO-2"];
        const issues = tickets.filter(issue => issue.fields.project.id === projectId(jql) && active.includes(issue.key));
        return ok({ issues: issues.slice(0, maxResults), isLast: issues.length <= maxResults });
      }
      return ok({ issues: fixture.access ? tickets.filter(matchesAssociation(jql)) : [] });
    }
    const issueId = path.match(/\/issue\/([^?]+)\?/)?.[1];
    if (issueId) {
      const ticket = byId(issueId);
      return ticket ? ok({ id: ticket.id, key: ticket.key, fields: ticket.fields }) : { ok: false, status: 404 };
    }
    throw new Error("Unexpected test Jira request: " + path);
  }
  const kvs = {
    get(key: string) {
      operations.push({ kind: "storage-get", path: key });
      const value = stored.get(`${installationId}:${key}`);
      if (!value && key !== "brief:" + project) throw new Error("Unexpected storage key: " + key);
      return structuredClone(value);
    },
    delete(key: string) {
      operations.push({ kind: "storage-delete", path: key });
      throw new Error("Unexpected storage deletion");
    },
    set(key: string, value: State) {
      operations.push({ kind: "storage-set", path: key });
      if (key !== "brief:" + project && !stored.has(`${installationId}:${key}`)) throw new Error("Unexpected storage key: " + key);
      if (fixture.failNextWrite === "before") {
        fixture.failNextWrite = undefined;
        throw new Error("simulated storage response failure");
      }
      stored.set(`${installationId}:${key}`, structuredClone(value));
      if (fixture.failNextWrite === "after") {
        fixture.failNextWrite = undefined;
        throw new Error("simulated storage response failure");
      }
    },
  };
  function requestConfluence(path: string) {
    if (path !== "/wiki/api/v2/pages/55") throw new Error("Unexpected test Confluence request: " + path);
    if (fixture.sourceFailure === "throw") throw new Error("temporary outage");
    if (fixture.sourceFailure === "server") return { ok: false, status: 503 };
    if (fixture.sourceFailure === "malformed") return { ok: true, status: 200, json: () => ({ title: "Example", version: {} }) };
    const allowed = overrides.pageAccess?.[`${installationId}:${caller.getStore()}`] ?? Boolean(fixture.version);
    return allowed ? ok({ title: "Example", version: { number: fixture.version ?? 11 } }) : { ok: false, status: 403 };
  }
  const api = {
    getAppContext: () => ({ installationAri: { installationId }, moduleKey: "get-work-context" }),
    asUser: (...requested: unknown[]) => {
      operations.push({ kind: "as-user", accountId: caller.getStore(), asUserArgumentCount: requested.length });
      return {
        requestJira: (path: string, options?: RequestOptions) => {
          if (overrides.missingConsent?.has(`${installationId}:${caller.getStore()}`)) throw new Error("Caller consent required");
          const request = options ?? { body: "" };
          const operation: Operation = { kind: "jira", path, method: request.method ?? "GET" };
          operations.push(operation);
          const response = overrides.requestJira ? overrides.requestJira(path, request, requestJira) : requestJira(path, request);
          operation.status = response.status;
          return response;
        },
        requestConfluence(path: string, options?: RequestOptions) {
          operations.push({ kind: "confluence", path, method: options?.method ?? "GET" });
          return overrides.requestConfluence ? overrides.requestConfluence(path, requestConfluence) : requestConfluence(path);
        },
      };
    },
    asApp: () => {
      operations.push({ kind: "as-app-factory" });
      return {
        requestJira(path: string, options: RequestOptions = { body: "" }) {
          operations.push({ kind: "as-app-jira", path, method: options.method ?? "GET" });
          if (path.includes("/mypermissions")) return ok({ permissions: {
            BROWSE_PROJECTS: { havePermission: true }, ADMINISTER_PROJECTS: { havePermission: true },
          } });
          return requestJira(path, options);
        },
        requestConfluence(path: string) {
          operations.push({ kind: "as-app-confluence", path, method: "GET" });
          return ok({ title: "Example", version: { number: 11 } });
        },
      };
    },
  };
  const NodeModule: typeof import("node:module") = require("node:module");
  const injected = new Map<string, unknown>([
    [require.resolve("@forge/kvs"), { kvs }],
    [require.resolve("@forge/api"), { route: (parts: TemplateStringsArray, ...values: unknown[]) => String.raw(parts, ...values), getAppContext: api.getAppContext, asUser: api.asUser, asApp: api.asApp, default: api }],
  ]);
  const entry = require.resolve("../../src/index.ts");
  const original = new Map([entry, ...injected.keys()].map((id) => [id, require.cache[id]]));
  try {
    for (const [id, exports] of injected) require.cache[id] = Object.assign(new NodeModule(id), { filename: id, loaded: true, exports });
    delete require.cache[entry];
    const { handler, getWorkContext } = require(entry);
    fixture.appRead = path => api.asApp().requestJira(path, { body: "" });
    fixture.appReadPage = id => api.asApp().requestConfluence(`/wiki/api/v2/pages/${id}`);
    fixture.action = (payload, context = { principal: { accountId: "viewer" }, installation: { ari: { installationId } } }) => caller.run(context.principal?.accountId ?? "", () => getWorkContext(payload, context));
    fixture.call = (payload = {}, issue?: {id: string}, role = "product") => caller.run(role, () => handler({
      context: { extension: { project: { id: project }, issue } },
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

module.exports = { createForgeFixture, matchesAssociation };
