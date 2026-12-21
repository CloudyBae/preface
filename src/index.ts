import type { ContextDraft, RuleFunctions } from "./rules.ts";

interface JiraIssue {
  key: string;
  fields: { project: { id: string | number }; summary: string; parent?: { key: string }; status?: { name: string } };
}
interface IssueSearch { issues: JiraIssue[]; nextPageToken?: string; isLast?: boolean }
interface Permissions { permissions: Record<string, { havePermission: boolean } | undefined> }
interface WorkspaceRequest {
  context: { accountId?: string; extension: { project?: { id: string }; issue?: { id: string } } };
  payload?: { action?: string; id?: string; issueIds?: unknown; item?: Record<string, unknown>; revision?: number; version?: number };
}
interface ProjectState { revision: number; items: (ContextDraft & { id: string })[] }
const { default: Resolver }: typeof import("@forge/resolver") = require("@forge/resolver");
const { default: api, route }: typeof import("@forge/api") = require("@forge/api");
const { kvs }: typeof import("@forge/kvs") = require("@forge/kvs");
const { randomUUID }: typeof import("node:crypto") = require("node:crypto");
const rules: RuleFunctions = require("./rules.ts");
const check: RuleFunctions["check"] = rules.check;
const { clean, freshness, relation } = rules;
const { workScopeOf }: typeof import("./shared/work-scope.ts") = require("./shared/work-scope.ts");
const resolver = new Resolver();
async function jira<T>(path: ReturnType<typeof route>, options?: Parameters<ReturnType<typeof api.asUser>["requestJira"]>[1]): Promise<T> {
  const r = await api.asUser().requestJira(path, options);
  check(r.ok, "Jira returned " + r.status + ". Check access and issue keys.");
  return r.json();
}
function compact(i: JiraIssue) {
  return {
    key: i.key,
    summary: i.fields.summary,
    parent: i.fields.parent?.key || "",
    status: i.fields.status?.name || "",
  };
}
async function issue(id: string, project: string) {
  const i = await jira<JiraIssue>(
    route`/rest/api/3/issue/${id}?fields=project,parent,summary,status`,
  );
  check(
    String(i.fields.project.id) === project,
    "Choose an issue in this project.",
  );
  return compact(i);
}
async function source(id: string) {
  try {
    const r = await api
      .asUser()
      .requestConfluence(route`/wiki/api/v2/pages/${id}`);
    if (!r.ok) return null;
    const p: { title: string; version?: { number: number } } = await r.json();
    return p.version && Number.isInteger(p.version.number)
      ? { title: p.title, version: p.version.number }
      : null;
  } catch {
    return null;
  }
}
async function execute({ context, payload = {} }: WorkspaceRequest) {
  const project = String(context.extension.project?.id);
  check(
    context.accountId && /^\d+$/.test(project),
    "Open this app in a Jira project.",
  );
  const { permissions: p } = await jira<Permissions>(
    route`/rest/api/3/mypermissions?projectId=${project}&permissions=BROWSE_PROJECTS,ADMINISTER_PROJECTS`,
  );
  check(p.BROWSE_PROJECTS?.havePermission, "Project access required.");
  const admin = !!p.ADMINISTER_PROJECTS?.havePermission;
  const key = "brief:" + project;
  const state = (await kvs.get<ProjectState>(key)) || { revision: 0, items: [] };
  const { items, revision } = state;
  const { action = "load", id } = payload;
  if (action !== "load") {
    check(admin, "Project admin required.");
    const old = items.find((x) => x.id === id);
    check(!id || old, "Unknown item.");
    if (old) {
      await Promise.all(old.keys.map((key) => issue(key, project)));
      if (old.page) check(await source(old.page), "Source unavailable.");
    }
    if (action === "linkCreated") {
      check(old && Array.isArray(payload.issueIds) && payload.issueIds.length > 0 &&
        payload.issueIds.length <= 8 && payload.issueIds.every((id) => typeof id === "string" && /^\d+$/.test(id)), "Invalid created issue IDs.");
      const created = await Promise.all(payload.issueIds.map((id) => issue(id, project)));
      const keys = [...new Set([...old.keys, ...created.map((item) => item.key)])];
      if (workScopeOf(old) === "project" || keys.length === old.keys.length)
        return { saved: true };
      check(payload.revision === revision, "Another change was saved. Refresh before confirming this link.");
      check(keys.length <= 8, "Link limit is 8 issues.");
      old.keys = keys;
      old.workScope = "linked";
      await kvs.set(key, { revision: revision + 1, items });
      return { saved: true };
    }
    check(
      payload.revision === revision,
      "Another change was saved. Refresh and try again.",
    );
    if (action === "save") {
      const item = payload.item;
      check(item && typeof item === "object", "Enter a context item.");
      const draft = clean(old && item.workScope === undefined && workScopeOf(old) === "unlinked"
        ? { ...item, workScope: "unlinked" }
        : item);
      draft.keys = [
        ...new Set(
          (await Promise.all(draft.keys.map((k) => issue(k, project)))).map(
            (i) => i.key,
          ),
        ),
      ];
      if (draft.page && draft.page !== old?.page) {
        const s = await source(draft.page);
        check(
          s,
          "Cannot read page. Verify the Confluence connection, permissions and numeric ID.",
        );
        draft.reviewed = s.version;
      } else if (draft.page) draft.reviewed = old?.reviewed;
      if (old) items.splice(items.indexOf(old), 1);
      check(items.length < 25, "Demo limit is 25 context items per project.");
      items.unshift({ ...draft, id: id || randomUUID() });
    } else if (action === "review" && old?.page) {
      const s = await source(old.page);
      check(
        s && s.version === payload.version,
        "Page changed or access lost. Refresh before reviewing.",
      );
      old.reviewed = s.version;
    } else if (action === "remove" && old) items.splice(items.indexOf(old), 1);
    else check(false, "Invalid action.");
    await kvs.set(key, { revision: revision + 1, items });
    return { saved: true };
  }
  const focus = context.extension.issue?.id;
  const current = focus ? await issue(focus, project) : null;
  const applicable = current ? items.filter((item) => relation(item, current)) : items;
  const pages = [...new Set(applicable.map((i) => i.page).filter(Boolean))];
  const sources = new Map<string, Awaited<ReturnType<typeof source>>>();
  for (let i = 0; i < pages.length; i += 4)
    await Promise.all(
      pages
        .slice(i, i + 4)
        .map(async (id) => sources.set(id, await source(id))),
    );
  let sprint: ReturnType<typeof compact>[] = [],
    notice = "";
  if (!current) {
    try {
      const result = await jira<IssueSearch>(route`/rest/api/3/search/jql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jql:
            "project = " +
            project +
            " AND sprint in openSprints() ORDER BY key ASC",
          fields: ["summary", "parent", "status"],
          maxResults: 50,
        }),
      });
      sprint = result.issues.map(compact);
      if (result.nextPageToken || result.isLast === false)
        notice = "Showing the first page of active sprint work.";
    } catch {
      notice = "Sprint data unavailable. Showing project context.";
    }
  }
  // Never expose unreadable issue keys. Only administrators can edit fully visible associations.
  const keys = [...new Set(applicable.flatMap((i) => i.keys))];
  const visible = new Set();
  for (let i = 0; i < keys.length; i += 40) {
    const jql =
      "project = " +
      project +
      " AND key in (" +
      keys.slice(i, i + 40).join(",") +
      ")";
    const res = await jira<IssueSearch>(route`/rest/api/3/search/jql`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jql, fields: ["summary"], maxResults: 40 }),
    });
    for (const x of res.issues) visible.add(x.key);
  }
  const shown = applicable
    .filter((x) => x.keys.every((k) => visible.has(k)))
    .map((x) => {
      if (!x.page) return x;
      const s = sources.get(x.page);
      if (!s)
        return {
          id: x.id,
          type: x.type,
          keys: x.keys,
          workScope: workScopeOf(x),
          title: "Source unavailable",
          why: "Check Confluence connection or access.",
          restricted: true,
        };
      return { ...x, source: s, freshness: freshness(x.reviewed, s.version) };
    });
  return {
    project,
    revision,
    admin,
    items: shown.map(item => ({ ...item,
      matches: (current ? [current] : sprint).filter(ticket => relation(item, ticket)).map(ticket => ticket.key),
      origin: current ? relation(item, current) : "",
    })),
    sprint,
    current,
    notice,
    hidden: admin && shown.length < applicable.length,
  };
}
export type Workspace = Extract<Awaited<ReturnType<typeof execute>>, { items: unknown }>;
export type WorkspaceItem = Workspace["items"][number];

resolver.define<WorkspaceRequest["payload"]>("workspace", async (req) => {
  try {
    return await execute({ context: { accountId: req.context.accountId, extension: req.context.extension }, payload: req.payload });
  } catch (e) {
    if (e instanceof Error && "publicMessage" in e && typeof e.publicMessage === "string") return { error: e.publicMessage };
    throw e;
  }
});
exports.handler = resolver.getDefinitions();
