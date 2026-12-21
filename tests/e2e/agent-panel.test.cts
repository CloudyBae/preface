const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp }: import("./support.cts").Tools = require("./support.cts");

const byTitle = ([left]: string[], [right]: string[]) => left.localeCompare(right);

function visibleCards() {
  return [...globalThis.document.querySelectorAll("article, [role=article]")]
    .filter((node) => node.checkVisibility())
    .map((node) => node instanceof globalThis.HTMLElement ? node.innerText : node.textContent ?? "");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isAgentResult(value: unknown): value is { issue_key: string; lookup: string; entries: { title: string; why: string; origin: string; origin_key?: string }[] } {
  return isRecord(value) && typeof value.issue_key === "string" && typeof value.lookup === "string" && Array.isArray(value.entries) && value.entries.every((entry) =>
    isRecord(entry) && typeof entry.title === "string" && typeof entry.why === "string" && typeof entry.origin === "string" &&
    (entry.origin_key === undefined || typeof entry.origin_key === "string"));
}

test("the engineer panel and agent action return the same permitted hierarchy context", { timeout: 90000 }, async (t) => {
  const fixture = createForgeFixture({
    extraIssues: [{ id: "27", key: "DEMO-4", projectId: "12" }],
    permissions: { "installation-12:engineer:12": { browse: true } },
    requestJira(path, options, fallback) {
      const response = fallback(path, options);
      if (!path.includes("/issue/27?") && !path.includes("/issue/DEMO-4?")) return response;
      const value = response.json?.();
      assert.ok(isRecord(value) && typeof value.key === "string" && isRecord(value.fields));
      const issue = { key: value.key, fields: value.fields };
      return { ok: true, status: 200, json: () => ({ ...issue, fields: { ...issue.fields, parent: { key: "DEMO-2" } } }) };
    },
  });
  fixture.state = { revision: 1, items: [
    { id: "background", type: "Objective", title: "Shared background", why: "Support the fictional migration.", status: "Confirmed", keys: [], workScope: "project", page: "" },
    { id: "direct-parent", type: "Commitment", title: "Partner identifiers", why: "Keep external IDs stable.", status: "Confirmed", keys: ["DEMO-1", "DEMO-2"], workScope: "linked", page: "" },
    { id: "inherited", type: "Commitment", title: "Validate the partner release", why: "Reserve two weeks for validation.", status: "Confirmed", keys: ["DEMO-1"], workScope: "linked", page: "" },
    { id: "sibling", type: "Decision", title: "Release logging", why: "Keep launch logs available.", status: "Confirmed", keys: ["DEMO-3"], workScope: "linked", page: "" },
    { id: "unrelated", type: "Requirement", title: "Billing audit", why: "Retain the billing trail.", status: "Confirmed", keys: ["DEMO-5"], workScope: "linked", page: "" },
    { id: "unlinked", type: "Commitment", title: "Future research", why: "Explore a later data export.", status: "Confirmed", keys: [], workScope: "unlinked", page: "" },
    { id: "mixed", type: "Requirement", title: "Restricted rollout", why: "Do not reveal mixed access.", status: "Confirmed", keys: ["DEMO-2", "SECRET-9"], workScope: "linked", page: "" },
  ] };

  const forbidden = ["Future research", "Explore a later data export.", "Restricted rollout", "Do not reveal mixed access.", "SECRET-9"];
  const expected = new Map([
    ["DEMO-2", [
      ["Shared background", "Support the fictional migration.", "project"],
      ["Partner identifiers", "Keep external IDs stable.", "direct"],
      ["Validate the partner release", "Reserve two weeks for validation.", "parent:DEMO-1"],
    ]],
    ["DEMO-3", [
      ["Shared background", "Support the fictional migration.", "project"],
      ["Partner identifiers", "Keep external IDs stable.", "parent:DEMO-1"],
      ["Validate the partner release", "Reserve two weeks for validation.", "parent:DEMO-1"],
      ["Release logging", "Keep launch logs available.", "direct"],
    ]],
    ["DEMO-4", [
      ["Shared background", "Support the fictional migration.", "project"],
      ["Partner identifiers", "Keep external IDs stable.", "parent:DEMO-2"],
    ]],
    ["DEMO-5", [
      ["Shared background", "Support the fictional migration.", "project"],
      ["Billing audit", "Retain the billing trail.", "direct"],
    ]],
  ]);
  await Promise.all([...expected].map(async ([key, wanted]) => {
    const result: unknown = await fixture.action({ issue_key: key }, {
      principal: { accountId: "engineer" },
      installation: { ari: { installationId: "installation-12" } },
    });
    assert.ok(isAgentResult(result));
    assert.equal(result.issue_key, key);
    assert.equal(result.lookup, "ok", key);
    const actualFacts = result.entries.map(({ title, why, origin, origin_key }) =>
      [title, why, origin_key === undefined ? origin : `${origin}:${origin_key}`]);
    assert.deepEqual(actualFacts.toSorted(byTitle), wanted.toSorted(byTitle), key);
    for (const excluded of forbidden) {
      assert.ok(!JSON.stringify(result).includes(excluded), `${key}: raw result unexpectedly included ${excluded}`);
    }
  }));

  const { origin, session } = await openApp(t, fixture);
  await Promise.all([...expected].map(async ([key, wanted]) => {
    const engineer = session("engineer-" + key);
    await engineer("open", origin + "/?engineer&issue=" + key);
    await engineer("wait", "--text", wanted[0][1]);
    const snapshot = await engineer("snapshot");
    const cards: unknown = JSON.parse(await engineer("eval", `(${visibleCards.toString()})()`));
    assert.ok(isStringArray(cards));
    const expectedCards = wanted.map(([title, why, factOrigin]) => {
      const panelOrigin = factOrigin === "project" ? "Project" : factOrigin === "direct" ? "Direct" : "From " + factOrigin.slice(7);
      return [title, why, panelOrigin];
    });
    const visibleFacts = cards.map(card => {
      const fact = expectedCards.find(([title, why]) => card.includes(title) && card.includes(why));
      assert.ok(fact, card);
      assert.deepEqual(card.match(/\b(?:Project|Direct|From DEMO-\d+)\b/g), [fact[2]], card);
      return fact;
    });
    assert.deepEqual(visibleFacts.toSorted(byTitle), expectedCards.toSorted(byTitle), key);
    for (const excluded of forbidden) {
      assert.ok(!snapshot.includes(excluded), `${key}: snapshot unexpectedly showed ${excluded}`);
      assert.ok(!cards.join(" ").includes(excluded), `${key}: cards unexpectedly showed ${excluded}`);
    }
  }));
});
