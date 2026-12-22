import type { ContextDraft, RuleFunctions } from "./rules.ts";

interface JiraIssue {
  key: string;
  fields: { project: { id: string | number }; summary: string; parent?: { key: string }; status?: { name: string } };
}
interface IssueSearch { issues: JiraIssue[]; nextPageToken?: unknown; isLast?: unknown }
const SPRINT_LIMIT = 50;
const PRIOR_KEY_LIMIT = 255;
const ISSUE_KEY = /^[A-Z][A-Z0-9_]*-[1-9]\d*$/;
const POSITIVE_DECIMAL_ID = /^[1-9]\d*$/;
interface Permissions { permissions: Record<string, { havePermission: unknown } | undefined> }
interface WorkspaceRequest {
  context: { accountId?: unknown; extension?: unknown };
  payload?: { action?: string; id?: string; issueIds?: unknown; item?: Record<string, unknown>; priorView?: unknown; revision?: number; version?: number };
}
interface ProjectState { revision: number; items: (ContextDraft & { id: string })[] }
const { default: Resolver }: typeof import("@forge/resolver") = require("@forge/resolver");
const { default: api, route, getAppContext }: typeof import("@forge/api") = require("@forge/api");
const { kvs }: typeof import("@forge/kvs") = require("@forge/kvs");
const { randomUUID }: typeof import("node:crypto") = require("node:crypto");
const rules: RuleFunctions = require("./rules.ts");
const { readIssueContext }: import("./read-issue-context.ts").Reader = require("./read-issue-context.ts");
const check: RuleFunctions["check"] = rules.check;
const { clean, freshness, relation } = rules;
const { workScopeOf }: typeof import("./shared/work-scope.ts") = require("./shared/work-scope.ts");
const resolver = new Resolver();
async function jira<T>(path: ReturnType<typeof route>, options?: Parameters<ReturnType<typeof api.asUser>["requestJira"]>[1]): Promise<T> {
  const r = await api.asUser().requestJira(path, options);
  check(r.ok, "Jira returned " + r.status + ". Check access and issue keys.");
  return r.json();
}
function hasMoreIssues({ isLast, nextPageToken }: IssueSearch) {
  const hasToken = typeof nextPageToken === "string" && nextPageToken.trim().length > 0;
  check(isLast === undefined || typeof isLast === "boolean", "Invalid Jira page marker.");
  check(nextPageToken === undefined || nextPageToken === null || hasToken, "Invalid Jira page token.");
  if (isLast !== undefined && nextPageToken !== undefined)
    check(isLast !== hasToken, "Inconsistent Jira page markers.");
  return isLast === false || hasToken;
}
function sprintIssue(issue: JiraIssue) {
  const fields = issue?.fields;
  check(typeof issue?.key === "string" && ISSUE_KEY.test(issue.key) &&
    typeof fields?.summary === "string" && fields.summary.trim() &&
    typeof fields.status?.name === "string" && fields.status.name.trim() &&
    (fields.parent == null || (typeof fields.parent.key === "string" && ISSUE_KEY.test(fields.parent.key))),
    "Invalid Jira sprint issue.");
  return compact(issue);
}
function compact(i: JiraIssue) {
  return {
    key: i.key,
    summary: i.fields.summary,
    parent: i.fields.parent?.key || "",
    status: i.fields.status?.name || "",
  };
}
async function resolveWorkContext(id: string, expectedProject?: string) {
  const result = await jira<Omit<JiraIssue, "key"> & { id?: unknown; key?: unknown }>(
    route`/rest/api/3/issue/${id}?fields=project,parent,summary,status`,
  );
  check(typeof result?.key === "string" && ISSUE_KEY.test(result.key), "Invalid Jira issue key.");
  const projectId: unknown = result.fields?.project?.id;
  check(
    typeof projectId === "string" ? POSITIVE_DECIMAL_ID.test(projectId) :
      typeof projectId === "number" && Number.isSafeInteger(projectId) && projectId > 0,
    "Invalid Jira project ID.",
  );
  const project = String(projectId);
  check(expectedProject === undefined || project === expectedProject, "Choose an issue in this project.");
  let issueId: string | undefined;
  if ("id" in result) {
    const returnedId = result.id;
    check(
      typeof returnedId === "string" ? POSITIVE_DECIMAL_ID.test(returnedId) :
        typeof returnedId === "number" && Number.isSafeInteger(returnedId) && returnedId > 0,
      "Invalid Jira issue ID.",
    );
    issueId = String(returnedId);
  }
  check(!/^\d+$/.test(id) || issueId === id, "Jira returned a different issue ID.");
  return { id: issueId, project, ...compact({ key: result.key, fields: result.fields }) };
}
type SourceResult =
  | { status: "available"; page: { title: string; version: number } }
  | { status: "unavailable" }
  | { status: "partial" };

async function source(id: string): Promise<SourceResult> {
  try {
    const r = await api
      .asUser()
      .requestConfluence(route`/wiki/api/v2/pages/${id}`);
    if ([401, 403, 404].includes(r.status ?? 0)) return { status: "unavailable" };
    if (!r.ok) return { status: "partial" };
    const value: unknown = await r.json();
    if (!value || typeof value !== "object") return { status: "partial" };
    if (!("title" in value) || typeof value.title !== "string" || !value.title.trim()) return { status: "partial" };
    if (!("version" in value) || !value.version || typeof value.version !== "object") return { status: "partial" };
    if (!("number" in value.version) || typeof value.version.number !== "number" || !Number.isSafeInteger(value.version.number) || value.version.number < 1) return { status: "partial" };
    return { status: "available", page: { title: value.title, version: value.version.number } };
  } catch {
    return { status: "partial" };
  }
}
function accessRefusal(error: string) {
  return { error, accessRefused: true };
}
async function projectPermissions(project: string) {
  const result = await jira<Permissions>(
    route`/rest/api/3/mypermissions?projectId=${project}&permissions=BROWSE_PROJECTS,ADMINISTER_PROJECTS`,
  ).catch(() => undefined);
  return result?.permissions;
}
async function recheckEditAccess(project: string, old: ContextDraft | undefined, focus?: string) {
  if (focus && !await resolveWorkContext(focus, project).catch(() => undefined))
    return accessRefusal("Issue access could not be verified.");
  const permissions = await projectPermissions(project);
  if (permissions?.BROWSE_PROJECTS?.havePermission !== true) return accessRefusal("Project access required.");
  if (permissions.ADMINISTER_PROJECTS?.havePermission !== true) return accessRefusal("Project admin required.");
  if (!old) return undefined;
  try {
    await Promise.all(old.keys.map((key) => resolveWorkContext(key, project)));
  } catch {
    return accessRefusal("Linked issue access could not be verified.");
  }
  if (old.page && (await source(old.page)).status !== "available") return accessRefusal("Source unavailable.");
  return undefined;
}
function extensionId(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value) || !("id" in value)) return undefined;
  return typeof value.id === "string" ? value.id : undefined;
}
async function execute({ context, payload = {} }: WorkspaceRequest) {
  if (typeof context.accountId !== "string" || !context.accountId.trim())
    return accessRefusal("Caller access could not be verified.");
  const { extension } = context;
  if (!extension || typeof extension !== "object" || Array.isArray(extension))
    return accessRefusal("Open this app in a Jira project.");
  const issueContext = "issue" in extension ? extension.issue : undefined;
  const projectContext = "project" in extension ? extension.project : undefined;
  const focus = extensionId(issueContext);
  const expectedProject = extensionId(projectContext);
  if (issueContext !== undefined && (!focus || !/^(?:[A-Z][A-Z0-9_]*-)?\d+$/.test(focus)))
    return accessRefusal("Open a valid Jira issue.");
  if ((projectContext !== undefined || !focus) && (!expectedProject || !/^\d+$/.test(expectedProject)))
    return accessRefusal("Open this app in a Jira project.");
  const current = focus ? await resolveWorkContext(focus, expectedProject).catch(() => undefined) : null;
  if (current === undefined || (focus && ISSUE_KEY.test(focus) && current?.key !== focus))
    return accessRefusal("Issue access could not be verified.");
  const project = current?.project ?? expectedProject;
  if (!project || !/^\d+$/.test(project)) return accessRefusal("Open this app in a Jira project.");
  const permissions = await projectPermissions(project);
  if (permissions?.BROWSE_PROJECTS?.havePermission !== true) return accessRefusal("Project access required.");
  const admin = permissions.ADMINISTER_PROJECTS?.havePermission === true;
  const key = "brief:" + project;
  const state = (await kvs.get<ProjectState>(key)) || { revision: 0, items: [] };
  const { items, revision } = state;
  const { action = "load", id } = payload;
  if (action !== "load") {
    if (!admin) return accessRefusal("Project admin required.");
    const old = items.find((x) => x.id === id);
    if (id && !old) return accessRefusal("Context unavailable. Refresh before continuing.");
    const retained = new Set(old?.keys);
    if (old) {
      try {
        for (const { key, id } of await Promise.all(old.keys.map((key) => resolveWorkContext(key, project)))) {
          retained.add(key);
          if (id) retained.add(id);
        }
      } catch {
        return accessRefusal("Linked issue access could not be verified.");
      }
      if (old.page && (await source(old.page)).status !== "available") {
        return accessRefusal("Source unavailable.");
      }
    }
    if (action === "linkCreated") {
      check(old && Array.isArray(payload.issueIds) && payload.issueIds.length > 0 &&
        payload.issueIds.length <= 8 && payload.issueIds.every((id) => typeof id === "string" && /^\d+$/.test(id)), "Invalid created issue IDs.");
      const created = await Promise.all(payload.issueIds.map((id) => resolveWorkContext(id, project))).catch(() => null);
      if (!created) {
        const error = "Jira could not verify the new issue in this project. Check access or retry.";
        if (payload.revision !== revision) return { error, retryLink: false };
        return await recheckEditAccess(project, old, focus) ?? { error, retryLink: true };
      }
      const keys = [...new Set([...old.keys, ...created.map((item) => item.key)])];
      if (workScopeOf(old) === "project" || keys.length === old.keys.length)
        return { saved: true };
      check(payload.revision === revision, "Another change was saved. Refresh before confirming this link.");
      check(keys.length <= 8, "Link limit is 8 issues.");
      const revised = { ...old, keys, workScope: "linked" as const };
      try {
        await kvs.set(key, { revision: revision + 1, items: items.map(item => item === old ? revised : item) });
      } catch {
        return await recheckEditAccess(project, revised, focus) ??
          { error: "Could not confirm the link was saved. Retry with the same issue.", retryLink: true };
      }
      return { saved: true };
    }
    if (payload.revision !== revision) {
      const prior = payload.priorView;
      if (prior !== undefined) {
        if (!prior || typeof prior !== "object" || Array.isArray(prior) || !("keys" in prior))
          return accessRefusal("Previously shown access could not be verified.");
        const keys = prior.keys;
        const page = "page" in prior ? prior.page : undefined;
        if (!Array.isArray(keys) || keys.length > 8 || keys.some((value) => typeof value !== "string" || value.length > PRIOR_KEY_LIMIT || !ISSUE_KEY.test(value)) ||
          (page !== undefined && page !== "" && (typeof page !== "string" || !/^\d{1,20}$/.test(page))))
          return accessRefusal("Previously shown access could not be verified.");
        try {
          await Promise.all(keys.filter((value) => !old?.keys.includes(value)).map((value) => resolveWorkContext(value, project)));
          if (typeof page === "string" && page && page !== old?.page && (await source(page)).status !== "available")
            return accessRefusal("Source unavailable.");
        } catch {
          return accessRefusal("Linked issue access could not be verified.");
        }
      }
    }
    check(
      payload.revision === revision,
      action === "save"
        ? "Someone saved a change. Copy any edits you want to keep, then select Cancel. Preface will refresh so you can compare the latest version."
        : "Another change was saved. Refresh and try again.",
    );
    if (action === "save") {
      const item = payload.item;
      check(item && typeof item === "object", "Enter a context item.");
      const draft = clean(old && item.workScope === undefined && workScopeOf(old) === "unlinked"
        ? { ...item, workScope: "unlinked" }
        : item);
      check(!old || draft.workScope !== "project" || item.workScope === "project" || workScopeOf(old) === "project",
        "Choose project scope explicitly before making this item visible across the project.");
      const linked = await Promise.allSettled(draft.keys.map((k) => resolveWorkContext(k, project)));
      if (linked.some((result, index) => result.status === "rejected" &&
        retained.has(draft.keys[index])))
        return accessRefusal("Linked issue access could not be verified.");
      if (linked.some((result) => result.status === "rejected")) {
        const refusal = await recheckEditAccess(project, old);
        if (refusal) return refusal;
        check(false, "Jira could not verify the proposed issues. Check the issue keys or IDs, project and access, then try again.");
      }
      draft.keys = [...new Set(linked.flatMap((result) => result.status === "fulfilled" ? [result.value.key] : []))];
      if (draft.page && draft.page !== old?.page) {
        const s = await source(draft.page);
        if (s.status !== "available") {
          const refusal = await recheckEditAccess(project, old);
          if (refusal) return refusal;
          check(false, "Cannot read page. Verify the Confluence connection, permissions and numeric ID.");
        }
        draft.reviewed = s.page.version;
      } else if (draft.page) draft.reviewed = old?.reviewed;
      if (old) items.splice(items.indexOf(old), 1);
      check(items.length < 25, "Demo limit is 25 context items per project.");
      items.unshift({ ...draft, id: id || randomUUID() });
    } else if (action === "review" && old?.page) {
      const s = await source(old.page);
      if (s.status !== "available") return accessRefusal("Source unavailable.");
      check(s.page.version === payload.version, "The page changed. Check the refreshed version before confirming.");
      old.reviewed = s.page.version;
    } else if (action === "remove" && old) items.splice(items.indexOf(old), 1);
    else check(false, "Invalid action.");
    await kvs.set(key, { revision: revision + 1, items });
    return { saved: true };
  }
  const applicable = current ? items.filter((item) => relation(item, current)) : items;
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
          maxResults: SPRINT_LIMIT,
        }),
      });
      const hasMore = hasMoreIssues(result);
      const rows = result.issues.map(sprintIssue);
      check(new Set(rows.map(row => row.key)).size === rows.length, "Duplicate sprint issue.");
      sprint = rows.slice(0, SPRINT_LIMIT);
      if (!sprint.length)
        notice = hasMore
          ? "Partial sprint results. No issues on this page. Showing Entire project."
          : "No visible active sprint work. Showing Entire project.";
      else if (hasMore || result.issues.length > SPRINT_LIMIT)
        notice = `Partial sprint results. Showing ${sprint.length} ${sprint.length === 1 ? "issue" : "issues"}. Preface shows up to ${SPRINT_LIMIT}.`;
    } catch {
      notice = "Sprint data unavailable. Showing Entire project.";
    }
  }
  const keys = [...new Set(applicable.flatMap((i) => i.keys))];
  const visible = new Set<string>();
  let associationPartial = false;
  for (let i = 0; i < keys.length; i += 40) {
    const batch = keys.slice(i, i + 40);
    const jql =
      "project = " +
      project +
      " AND key in (" +
      batch.join(",") +
      ")";
    try {
      const res = await jira<IssueSearch>(route`/rest/api/3/search/jql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jql, fields: ["summary"], maxResults: 40 }),
      });
      check(Array.isArray(res.issues), "Invalid Jira search response.");
      if (hasMoreIssues(res)) associationPartial = true;
      const batchKeys = new Set(batch);
      check(res.issues.every((x) => x && typeof x.key === "string" && x.key.length > 0), "Invalid Jira search issue.");
      for (const x of res.issues) if (batchKeys.has(x.key)) visible.add(x.key);
    } catch {
      associationPartial = true;
    }
  }
  const authorized = applicable.filter((x) => x.keys.every((k) => visible.has(k)));
  const pages = [...new Set(authorized.map((item) => item.page).filter(Boolean))];
  const sources = new Map<string, SourceResult>();
  for (let i = 0; i < pages.length; i += 4)
    await Promise.all(
      pages.slice(i, i + 4).map(async (id) => sources.set(id, await source(id))),
    );
  const shown = authorized
    .map((x) => {
      if (!x.page) return x;
      const result = sources.get(x.page);
      if (!result || result.status !== "available")
        return {
          id: x.id,
          type: x.type,
          keys: x.keys,
          workScope: workScopeOf(x),
          title: "Source unavailable",
          why: "Check Confluence connection or access.",
          restricted: true,
        };
      return { ...x, source: result.page, freshness: freshness(x.reviewed, result.page.version) };
    });
  const sourceStatus = [...sources.values()].some((result) => result.status === "partial")
    ? "partial"
    : "complete";
  return {
    project,
    revision,
    admin,
    items: shown.map(item => ({ ...item,
      matches: (current ? [current] : sprint).filter(ticket => relation(item, ticket)).map(ticket => ticket.key),
      origin: current ? relation(item, current) : "",
    })),
    sprint,
    current: current ? { key: current.key, summary: current.summary, parent: current.parent, status: current.status } : null,
    notice,
    sourceStatus,
    associationStatus: associationPartial ? "partial" : "complete",
    hidden: admin && shown.length < applicable.length,
  };
}
export type Workspace = Extract<Awaited<ReturnType<typeof execute>>, { items: unknown }>;
export type WorkspaceItem = Workspace["items"][number];

exports.getWorkContext = (payload: unknown, context: unknown) => readIssueContext(
  payload,
  context,
  getAppContext,
  async (accountId, key) => {
    const result = await execute({ context: { accountId, extension: { issue: { id: key } } } });
    return isWorkspace(result) && result.current?.key === key ? result : undefined;
  },
);

function isWorkspace(value: Awaited<ReturnType<typeof execute>>): value is Workspace {
  return typeof value === "object" && value !== null && "items" in value;
}

resolver.define<WorkspaceRequest["payload"]>("workspace", async (req) => {
  try {
    return await execute({ context: { accountId: req.context.accountId, extension: req.context.extension }, payload: req.payload });
  } catch (e) {
    if (e instanceof Error && "publicMessage" in e && typeof e.publicMessage === "string") return { error: e.publicMessage };
    throw e;
  }
});
exports.handler = resolver.getDefinitions();
