const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp, articleActions }: import("./support.cts").Tools = require("./support.cts");

const byTitle = ([left]: string[], [right]: string[]) => left.localeCompare(right);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

function isAgentResult(value: unknown): value is {
  issue_key: string;
  lookup: string;
  entries: { title: string; why: string; origin: string }[];
} {
  return isRecord(value) && typeof value.issue_key === "string" && typeof value.lookup === "string" &&
    Array.isArray(value.entries) && value.entries.every((entry) => isRecord(entry) &&
      typeof entry.title === "string" && typeof entry.why === "string" && typeof entry.origin === "string");
}

function facts({ entries }: { entries: { title: string; why: string; origin: string }[] }) {
  return entries.map(({ title, why, origin }) => [title, why, origin]).toSorted(byTitle);
}

test("an engineer sees a new commitment only after Product confirms its issue link", { timeout: 90_000 }, async (t) => {
  const fixture = createForgeFixture();
  const title = "Partner validation window";
  const why = "Reserve two weeks for partner validation.";
  const background = "The team supports the fictional customer migration.";
  const existingTitle = "Release logging";
  const existingWhy = "Keep launch logs available.";
  fixture.state = { revision: 0, items: [
    { id: "background", type: "Objective", title: "Migration objective", why: background, status: "Confirmed", keys: [], workScope: "project", page: "" },
    { id: "existing", type: "Commitment", title: existingTitle, why: existingWhy, status: "Confirmed", keys: ["DEMO-3"], workScope: "linked", page: "" },
  ] };

  async function readTicket(key: string) {
    const result = await fixture.action({ issue_key: key }, {
      principal: { accountId: "engineer" },
      installation: { ari: { installationId: "installation-12" } },
    });
    assert.ok(isAgentResult(result));
    assert.equal(result.lookup, "ok");
    assert.equal(result.issue_key, key);
    return result;
  }

  assert.equal((await fixture.call({
    action: "save", revision: fixture.state.revision,
    item: { type: "Commitment", title, why, status: "Confirmed", workScope: "unlinked", keys: "" },
  })).saved, true);
  const { origin: appOrigin, session } = await openApp(t, fixture);
  const product = session("product");
  await product("open", appOrigin);
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", title);
  const create = articleActions(await product("snapshot"), title).find(action => action.name === "Create Jira issue");
  assert.ok(create);
  await product("click", create.ref);
  await product("wait", "--text", "Confirm link");
  const jiraResults = async () => JSON.parse(await product("eval", "JSON.parse(sessionStorage.getItem('jiraResults'))"));
  assert.deepEqual(await jiraResults(), [["23"]]);

  const projectFact = ["Migration objective", background, "project"];
  const before = await readTicket("DEMO-2");
  assert.ok(!JSON.stringify(before).includes(title) && !JSON.stringify(before).includes(why));
  assert.deepEqual(facts(before), [projectFact]);

  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "--text", "Project context");
  assert.deepEqual(await jiraResults(), [["23"]]);
  const after = await readTicket("DEMO-2");
  assert.deepEqual(facts(after), [projectFact, [title, why, "direct"]].toSorted(byTitle));
  const retained = await readTicket("DEMO-3");
  assert.deepEqual(facts(retained), [projectFact, [existingTitle, existingWhy, "direct"]].toSorted(byTitle));
});
