import type { WorkScope } from "./shared/work-scope.ts";

export interface ContextDraft {
  type: string;
  title: string;
  why: string;
  owner: string;
  date: string;
  status: string;
  url: string;
  page: string;
  keys: string[];
  workScope: WorkScope;
  reviewed?: number;
}

const { isCalendarDate }: typeof import("./shared/calendar-date.ts") = require("./shared/calendar-date.ts");
const { workScopeOf }: typeof import("./shared/work-scope.ts") = require("./shared/work-scope.ts");
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw Object.assign(new Error(message), { publicMessage: message });
}
const textValue: (value: unknown) => string = String;
function clean(input: Record<string, unknown>): ContextDraft {
  function field(name: string, max: number): string {
    const value = textValue(input[name] ?? "").trim();
    check(value.length <= max, name + " is too long.");
    return value;
  }
  const out = {
    type: field("type", 20), title: field("title", 120), why: field("why", 400),
    owner: field("owner", 80), date: field("date", 10), status: field("status", 20), url: field("url", 500),
  };
  check(out.title && out.why, "Enter a title and a reason.");
  check(
    [
      "Objective",
      "Commitment",
      "Requirement",
      "Decision",
      "Reference",
    ].includes(out.type),
    "Invalid type.",
  );
  check(
    ["Confirmed", "Target", "Proposed"].includes(out.status),
    "Invalid status.",
  );
  check(!out.date || isCalendarDate(out.date), "Check the date.");
  if (out.url) {
    const url = URL.canParse(out.url) && new URL(out.url);
    check(
      url && url.protocol === "https:" && !url.username && !url.password,
      "Use an HTTPS link.",
    );
    out.url = url.href;
  }
  const page = textValue(input.page || "").trim();
  check(
    !page || /^\d{1,20}$/.test(page),
    "Use the numeric Confluence page ID.",
  );
  check(!page || !out.url, "Choose a page ID or an external URL.");
  check(input.keys === undefined || typeof input.keys === "string", "Enter Jira keys as text.");
  const keys = [
    ...new Set(
      textValue(input.keys || "")
        .toUpperCase()
        .split(/[,\s]+/)
        .filter(Boolean),
    ),
  ];
  check(
    keys.length <= 8 &&
      keys.every((k) => /^(?:[A-Z][A-Z0-9_]*-)?\d+$/.test(k)),
    "Enter up to 8 Jira keys, separated by commas.",
  );
  check(!textValue(input.keys || "").trim() || keys.length, "Enter a Jira key.");
  check(input.workScope === undefined || typeof input.workScope === "string", "Choose a valid work scope.");
  const workScope = input.workScope === undefined ? workScopeOf({ keys }) : input.workScope;
  check(workScope === "project" || workScope === "linked" || workScope === "unlinked", "Invalid work scope.");
  check((workScope === "linked") === Boolean(keys.length), "Select linked work and enter its issue keys, or choose a scope without keys.");
  return { ...out, keys, workScope, page };
}
function relation(item: { keys: string[]; workScope?: WorkScope }, issue: { key: string; parent?: string }) {
  if (workScopeOf(item) === "project") return "Project";
  if (workScopeOf(item) === "unlinked") return "";
  if (item.keys.includes(issue.key)) return "Direct";
  if (issue.parent && item.keys.includes(issue.parent))
    return "From " + issue.parent;
  return "";
}
function freshness(reviewed: unknown, current: unknown) {
  if (![reviewed, current].every(value => typeof value === "number" && Number.isSafeInteger(value) && value > 0)) return "Unavailable";
  return current === reviewed ? "Reviewed" : "Review needed";
}
export type RuleFunctions = { check: typeof check; clean: typeof clean; relation: typeof relation; freshness: typeof freshness };
module.exports = { check, clean, relation, freshness };
