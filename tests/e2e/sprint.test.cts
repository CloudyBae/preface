const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp, articleActions }: import("./support.cts").Tools = require("./support.cts");

test("active sprint reasons stay scoped, distinct and navigable", { timeout: 90000 }, async (t) => {
  const firstSprint = ["DEMO-2"], secondSprint = ["DEMO-3"];
  const active = [...firstSprint];
  const fixture = createForgeFixture({ sprintKeys: active });
  fixture.state = { revision: 1, items: [
    { id: "direct", type: "Commitment", title: "Partner test", why: "Reserve two weeks for partner validation.", status: "Confirmed", keys: ["DEMO-2"], workScope: "linked", page: "" },
    { id: "inherited", type: "Requirement", title: "Epic gate", why: "The epic must pass customer acceptance.", status: "Confirmed", keys: ["DEMO-1"], workScope: "linked", page: "" },
    { id: "future", type: "Commitment", title: "Future client rollout", why: "Prepare the next client's rollout.", status: "Confirmed", keys: ["DEMO-5"], workScope: "linked", page: "" },
  ] };
  const { origin, session } = await openApp(t, fixture);
  const engineer = session("sprint");
  await engineer("open", origin + "/?engineer&workspace");
  await engineer("wait", "--load", "networkidle");
  const initial = await engineer("snapshot");
  assert.match(initial, /Validate/);
  assert.doesNotMatch(initial, /Ship|Future client rollout/);
  active.push(...secondSprint);
  await engineer("find", "role", "button", "click", "--name", "Refresh", "--exact");
  await engineer("wait", "--load", "networkidle");
  const workspace = await engineer("snapshot");
  assert.match(workspace, /Ship/);
  assert.match(workspace, /Active sprints/);
  const validation = await engineer("find", "role", "article", "text", "--name", "DEMO-2", "--exact");
  const shipping = await engineer("find", "role", "article", "text", "--name", "DEMO-3", "--exact");
  assert.match(validation, /Validate/);
  assert.match(validation, /\bOpen\b/);
  assert.match(validation, /Reserve two weeks for partner validation\./);
  assert.match(validation, /The epic must pass customer acceptance\./);
  assert.match(shipping, /Ship/);
  assert.match(shipping, /\bOpen\b/);
  assert.match(shipping, /The epic must pass customer acceptance\./);
  assert.doesNotMatch(shipping, /Reserve two weeks for partner validation/);
  assert.doesNotMatch(workspace, /Future client rollout|Prepare the next client's rollout/);
  assert.doesNotMatch(workspace, /Add context|Create Jira issue/);
  async function visit(key: string) {
    const tree = await engineer("snapshot");
    const ticket = articleActions(tree, key).find(control => control.name.includes(key));
    assert.ok(ticket, tree);
    await engineer("click", ticket.ref);
    assert.equal((await engineer("get", "text", "#bridge-destination")).trim(), "/browse/" + key);
  }
  await visit("DEMO-2");
  await visit("DEMO-3");
});

test("a failed relevant source does not claim that the task has no rationale", { timeout: 90000 }, async (t) => {
  const fixture = createForgeFixture({ sprintKeys: ["DEMO-2", "DEMO-3"] });
  fixture.sourceFailure = "server";
  fixture.state = { revision: 1, items: [
    { id: "source", type: "Decision", title: "Partner sign-off", why: "Obtain customer sign-off before release.", status: "Confirmed", keys: ["DEMO-1"], workScope: "linked", page: "55" },
    { id: "visible", type: "Requirement", title: "Release evidence", why: "Keep signed validation results with the release.", status: "Confirmed", keys: ["DEMO-2"], workScope: "linked", page: "" },
  ] };
  const { origin, session } = await openApp(t, fixture);
  const engineer = session("source-outage");
  await engineer("open", origin + "/?engineer&workspace");
  await engineer("wait", "--load", "networkidle");
  const workspace = await engineer("find", "role", "article", "text", "--name", "DEMO-2", "--exact");
  assert.match(workspace, /source.*(?:unavailable|cannot|failed|could not)/i);
  assert.doesNotMatch(await engineer("snapshot"), /Partner sign-off|Obtain customer sign-off/);
  assert.match(workspace, /Keep signed validation results with the release\./);
  const onlyProtected = await engineer("find", "role", "article", "text", "--name", "DEMO-3", "--exact");
  assert.match(onlyProtected, /source.*(?:unavailable|cannot|failed|could not)/i);
  assert.doesNotMatch(onlyProtected, /No linked rationale yet|Keep signed validation/);
});
