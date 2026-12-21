const assert: typeof import("node:assert/strict") = require("node:assert/strict");

function assertSprintFallback(notice: string, outcome: "empty" | "partial" | "unavailable") {
  assert.match(notice, /\bsprints?\b/i);
  assert.match(notice, /entire project/i);
  const noWork = /\b(?:no|zero|0)\s+(?:(?:visible|active|sprint|matching|open) )*(?:work|issues|tasks|results|sprints)\b|\b(?:sprints?|results?|page) (?:is|are|was|were) empty\b|\bnone (?:were )?found\b/i;
  const failed = /\b(?:unavailable|failed|could not|couldn['’]t|cannot|can['’]t|unable to|error (?:prevented|loading|retrieving))\b/i;
  const partial = /\b(?:partial|incomplete|first page)\b/i;
  assert.equal(noWork.test(notice), outcome !== "unavailable", notice);
  assert.equal(failed.test(notice), outcome === "unavailable", notice);
  assert.equal(partial.test(notice), outcome === "partial", notice);
}

function assertSprintCoverage(notice: string, shown: number) {
  assert.match(notice, /\b(?:partial|incomplete|truncated)\b/i);
  const limit = /\b(?:up to|at most|limit|maximum|max|cap)(?: of| is)?[: ]+50\b|\b50[ -](?:issues? )?(?:limit|maximum|max|cap)\b/i;
  assert.match(notice, limit);
  const displayed = notice.replace(limit, "");
  const count = displayed.match(/\b(?:showing|displaying|visible|displayed|shown|list (?:has|shows|contains))[: ]+(\d+)(?= (?:sprint )?(?:issues?|tasks?)\b|[.,;)]|$)/i)
    ?? displayed.match(/\b(\d+)(?: (?:sprint )?(?:issues?|tasks?))?(?: are| is)? (?:visible|shown|displayed)\b/i);
  assert.equal(count?.[1], String(shown), notice);
}

export type NoticeChecks = { assertSprintFallback: typeof assertSprintFallback; assertSprintCoverage: typeof assertSprintCoverage };
module.exports = { assertSprintFallback, assertSprintCoverage };
