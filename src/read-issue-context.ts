import type { Workspace, WorkspaceItem } from "./index.ts";

type Source =
  | { kind: "confluence"; page_id: string; title: string; reviewed_version?: number; current_version: number; review_state: "reviewed" | "review_needed" | "unverified" }
  | { kind: "https"; url: string };
type Entry = { type: string; title: string; why: string; status: string; origin: "project" | "direct" | "parent"; date?: string; owner?: string; origin_key?: string; source?: Source };
type ReadResult = { issue_key: string; lookup: "ok" | "partial"; entries: Entry[] } | { lookup: "unavailable"; entries: never[] };
type TrustedContext = { principal?: { accountId?: unknown }; installation?: { ari?: { installationId?: unknown } } };
type WorkspaceLoader = (accountId: string, issueKey: string) => Promise<Workspace | undefined>;

function validIssueKey(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z][A-Z0-9_]*-[1-9]\d*$/u.test(value);
}

const WORK_CONTEXT_MODULE_KEY = "get-work-context";

function hasExactOwnKeys(value: unknown, expected: readonly string[]): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype) return false;
  const keys = Reflect.ownKeys(value);
  if (keys.length !== expected.length || keys.some(key => typeof key !== "string" || !expected.includes(key))) return false;
  return expected.every(key => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return descriptor !== undefined && descriptor.enumerable === true && Object.hasOwn(descriptor, "value");
  });
}

function validHostedContext(value: unknown, runtimeModuleKey: string): boolean {
  const baseKeys = ["moduleKey", "cloudId", "userAccess"];
  const hasJira = hasExactOwnKeys(value, [...baseKeys, "jira"]);
  const hasConfluence = hasExactOwnKeys(value, [...baseKeys, "confluence"]);
  if (!hasExactOwnKeys(value, baseKeys) && !hasJira && !hasConfluence) return false;
  const pageContext = value[hasJira ? "jira" : "confluence"];
  if ((hasJira || hasConfluence) && (pageContext === null || typeof pageContext !== "object" || Array.isArray(pageContext))) return false;
  if (value.moduleKey !== WORK_CONTEXT_MODULE_KEY || value.moduleKey !== runtimeModuleKey) return false;
  if (typeof value.cloudId !== "string" || value.cloudId.trim().length === 0) return false;
  if (!hasExactOwnKeys(value.userAccess, ["enabled", "hasAccess"])) return false;
  return typeof value.userAccess.enabled === "boolean" && value.userAccess.hasAccess === true;
}

function issueKeyFromPayload(value: unknown, runtimeModuleKey: string): string | undefined {
  if (hasExactOwnKeys(value, ["issue_key"])) {
    return validIssueKey(value.issue_key) ? value.issue_key : undefined;
  }
  const withContext = hasExactOwnKeys(value, ["issue_key", "context"]);
  const withToken = hasExactOwnKeys(value, ["issue_key", "context", "contextToken"]);
  if (!withContext && !withToken) return undefined;
  if (!validIssueKey(value.issue_key) || (withToken && (typeof value.contextToken !== "string" || value.contextToken.trim().length === 0))) return undefined;
  if (!validHostedContext(value.context, runtimeModuleKey)) return undefined;
  return value.issue_key;
}

function hasSource(item: WorkspaceItem): item is Extract<WorkspaceItem, { source: unknown }> {
  return "source" in item;
}

function projectEntry(item: WorkspaceItem): Entry | undefined {
  if ("restricted" in item) return undefined;
  const origin = item.origin;
  if (origin !== "Project" && origin !== "Direct" && !origin.startsWith("From ")) { return undefined; }
  const entry: Entry = {
    type: item.type,
    title: item.title,
    why: item.why,
    status: item.status,
    origin: origin === "Project" ? "project" : origin === "Direct" ? "direct" : "parent",
  };
  if (item.date) { entry.date = item.date; }
  if (item.owner) { entry.owner = item.owner; }
  if (origin.startsWith("From ")) { entry.origin_key = origin.slice(5); }
  if (item.page && hasSource(item) && item.source) {
    let reviewState: "reviewed" | "review_needed" | "unverified" = "unverified";
    if (item.freshness === "Reviewed") { reviewState = "reviewed"; }
    else if (item.freshness === "Review needed") { reviewState = "review_needed"; }
    entry.source = {
      kind: "confluence",
      page_id: item.page,
      title: item.source.title,
      ...(reviewState === "unverified" || item.reviewed === undefined ? {} : { reviewed_version: item.reviewed }),
      current_version: item.source.version,
      review_state: reviewState,
    };
  } else if (item.url) { entry.source = { kind: "https", url: item.url }; }
  return entry;
}

async function readIssueContext(
  payload: unknown,
  context: unknown,
  getAppContext: () => { installationAri: { installationId: string }; moduleKey: string },
  load: WorkspaceLoader,
): Promise<ReadResult> {
  const unavailable: ReadResult = { lookup: "unavailable", entries: [] };
  if (context === null || typeof context !== "object") return unavailable;
  const trusted = context as TrustedContext;
  const accountId = trusted.principal?.accountId;
  const installationId = trusted.installation?.ari?.installationId;
  if (typeof accountId !== "string" || !accountId.trim() || typeof installationId !== "string" || !installationId.trim()) return unavailable;
  try {
    const appContext = getAppContext();
    if (installationId !== appContext.installationAri.installationId) return unavailable;
    const issueKey = issueKeyFromPayload(payload, appContext.moduleKey);
    if (issueKey === undefined) return unavailable;
    const workspace = await load(accountId, issueKey);
    if (!workspace) return unavailable;
    const entries = workspace.items.flatMap((item) => {
      const entry = projectEntry(item);
      return entry ? [entry] : [];
    });
    const partial = workspace.sourceStatus === "partial" || workspace.associationStatus === "partial";
    return { issue_key: issueKey, lookup: partial ? "partial" : "ok", entries };
  } catch { return unavailable; }
}
export type Reader = { readIssueContext: typeof readIssueContext };
module.exports = { readIssueContext };
