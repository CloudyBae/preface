const { isCalendarDate } = require("./calendar-date.mts");
const { workScopeOf } = require("./work-scope.mts");
function check(ok, message) {
  if (!ok) throw Object.assign(new Error(message), { publicMessage: message });
}
function clean(input) {
  const out = {};
  for (const [field, max] of Object.entries({
    type: 20,
    title: 120,
    why: 400,
    owner: 80,
    date: 10,
    status: 20,
    url: 500,
  })) {
    const s = String(input[field] ?? "").trim();
    check(s.length <= max, field + " is too long.");
    out[field] = s;
  }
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
  const page = String(input.page || "").trim();
  check(
    !page || /^\d{1,20}$/.test(page),
    "Use the numeric Confluence page ID.",
  );
  check(!page || !out.url, "Choose a page ID or an external URL.");
  out.page = page;
  out.keys = [
    ...new Set(
      String(input.keys || "")
        .toUpperCase()
        .split(/[,\s]+/)
        .filter(Boolean),
    ),
  ];
  check(
    out.keys.length <= 8 &&
      out.keys.every((k) => /^(?:[A-Z][A-Z0-9_]*-)?\d+$/.test(k)),
    "Enter up to 8 Jira keys, separated by commas.",
  );
  check(!String(input.keys || "").trim() || out.keys.length, "Enter a Jira key.");
  out.workScope = input.workScope ?? workScopeOf(out);
  check(["project", "linked", "unlinked"].includes(out.workScope), "Invalid work scope.");
  check((out.workScope === "linked") === Boolean(out.keys.length), "Select linked work and enter its issue keys, or choose a scope without keys.");
  return out;
}
function relation(item, issue) {
  if (workScopeOf(item) === "project") return "Project";
  if (workScopeOf(item) === "unlinked") return "";
  if (item.keys.includes(issue.key)) return "Direct";
  if (issue.parent && item.keys.includes(issue.parent))
    return "From " + issue.parent;
  return "";
}
function freshness(reviewed, current) {
  if (!Number.isInteger(current)) return "Unavailable";
  return current === reviewed ? "Reviewed" : "Review needed";
}
module.exports = { check, clean, relation, freshness };
