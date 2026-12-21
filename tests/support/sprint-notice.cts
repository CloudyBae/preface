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

export type NoticeCheck = typeof assertSprintFallback;
module.exports = assertSprintFallback;
