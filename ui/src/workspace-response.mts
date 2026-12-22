import type { Workspace as ResolverWorkspace } from "../../src/index.ts";
import type { ContextDraft } from "../../src/rules.ts";
import { isCalendarDate } from "../../src/shared/calendar-date.ts";

export interface WorkspaceItem extends Partial<Omit<ContextDraft, "type" | "title" | "why" | "keys">> {
  id: string;
  type: string;
  title: string;
  why: string;
  keys: string[];
  matches: string[];
  origin: string;
  restricted?: boolean;
  source?: { title: string; version: number };
  freshness?: "Reviewed" | "Review needed" | "Unavailable";
}

export type Workspace = Omit<ResolverWorkspace, "items" | "saved" | keyof PublicError> & { items: WorkspaceItem[] };
export type MutationAction = "save" | "remove" | "linkCreated" | "review";

const issueKey = /^[A-Z][A-Z0-9_]*-[1-9]\d*$/;
const relation = /^(?:Project|Direct|From [A-Z][A-Z0-9_]*-[1-9]\d*)?$/;
const optionalText = ["owner", "status"] as const;
const visibleFields = [...optionalText, "date", "url", "page", "reviewed", "source", "freshness"] as const;
const itemFields: ReadonlySet<string> = new Set<keyof WorkspaceItem>([
  "id", "type", "title", "why", "keys", "matches", "origin", "workScope", "restricted", ...visibleFields,
]);

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validRows(value: unknown, valid: (row: unknown) => boolean): boolean {
  if (!Array.isArray(value)) return false;
  const entries: unknown[] = value;
  for (const row of entries) {
    if (!valid(row)) return false;
  }
  return true;
}

function jiraKey(value: unknown): boolean {
  return typeof value === "string" && issueKey.test(value);
}

function version(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function validCompleteness(value: unknown): boolean {
  return value === "complete" || value === "partial";
}

function validIssue(value: unknown): boolean {
  return record(value) && jiraKey(value.key) && typeof value.summary === "string" &&
    typeof value.status === "string" && (value.parent === "" || jiraKey(value.parent));
}

function externalUrl(value: unknown): boolean {
  if (value === "") return true;
  if (typeof value !== "string" || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === "https:" && url.username === "" && url.password === "";
}

function validItem(value: unknown): boolean {
  if (!record(value) || Object.keys(value).some(field => !itemFields.has(field)) || typeof value.id !== "string" || !value.id.trim() ||
    typeof value.title !== "string" || typeof value.why !== "string" || typeof value.type !== "string" ||
    !validRows(value.keys, jiraKey) || !validRows(value.matches, jiraKey) ||
    typeof value.origin !== "string" || !relation.test(value.origin) ||
    (value.workScope !== undefined && value.workScope !== "project" && value.workScope !== "linked" && value.workScope !== "unlinked") ||
    (value.restricted !== undefined && typeof value.restricted !== "boolean")) return false;

  if (value.restricted) return visibleFields.every(field => value[field] === undefined);
  if (!optionalText.every(field => value[field] === undefined || typeof value[field] === "string")) return false;
  const { date, url, page, reviewed, source, freshness } = value;
  const pageBacked = typeof page === "string" && page.length > 0;
  return (date === undefined || (typeof date === "string" && (date === "" || isCalendarDate(date)))) &&
    (url === undefined || externalUrl(url)) &&
    (page === undefined || (typeof page === "string" && /^(?:\d{1,20})?$/.test(page))) &&
    (reviewed === undefined || (typeof reviewed === "number" && Number.isFinite(reviewed))) &&
    (!pageBacked || (source !== undefined && freshness !== undefined)) &&
    (source === undefined ||
      (typeof page === "string" && page.length > 0 && record(source) &&
       typeof source.title === "string" && source.title.trim().length > 0 && version(source.version))) &&
    (freshness === undefined || (source !== undefined &&
      (freshness === "Unavailable" || ((freshness === "Reviewed" || freshness === "Review needed") && version(reviewed)))));
}

function workspace(value: unknown): value is Workspace {
  return record(value) && typeof value.project === "string" && /^\d+$/.test(value.project) &&
    typeof value.revision === "number" && Number.isSafeInteger(value.revision) && value.revision >= 0 &&
    typeof value.admin === "boolean" && typeof value.hidden === "boolean" && typeof value.notice === "string" &&
    validCompleteness(value.sourceStatus) && validCompleteness(value.associationStatus) &&
    (value.current === null || validIssue(value.current)) && validRows(value.sprint, validIssue) && validRows(value.items, validItem);
}

function hideRestrictedText(row: WorkspaceItem): WorkspaceItem {
  if (!row.restricted) return row;
  const { id, type, keys, matches, origin, workScope } = row;
  return {
    id, type, keys, matches, origin, workScope, restricted: true,
    title: "Source unavailable", why: "Check Confluence connection or access.",
  };
}

type PublicError = { error: string; accessRefused?: true; retryLink?: boolean };
type DecodedResponse = Workspace | { saved: true } | PublicError | undefined;

export function decodeWorkspaceResponse(response: unknown, action: "load" | MutationAction): DecodedResponse {
  if (!record(response)) return undefined;
  if ("body" in response && (
    !Object.hasOwn(response, "body") || Object.keys(response).some(key => key !== "body" && key !== "metadata") ||
    (response.metadata !== undefined && !record(response.metadata))
  )) return undefined;

  const result = "body" in response ? response.body : response;
  if (!record(result) || "body" in result) return undefined;
  const { error, accessRefused, retryLink, saved } = result;
  const fields = Object.keys(result);
  if ("error" in result) {
    if (!fields.includes("error") || typeof error !== "string" || !error.trim()) return undefined;
    if (fields.length === 1) return { error };
    if (fields.length !== 2) return undefined;
    if (fields.includes("accessRefused") && accessRefused === true) return { error, accessRefused };
    if (fields.includes("retryLink") && action === "linkCreated" && typeof retryLink === "boolean")
      return { error, retryLink };
    return undefined;
  }
  if ("retryLink" in result || "accessRefused" in result) return undefined;
  if (action === "load") {
    if ("saved" in result || !workspace(result)) return undefined;
    return {
      ...result,
      items: result.items.map(hideRestrictedText),
    };
  }
  return fields.length === 1 && fields[0] === "saved" && saved === true ? { saved } : undefined;
}
