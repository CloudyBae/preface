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

for (const outcome of ["empty", "unavailable"]) {
  test(`${outcome} sprints keep the project readable on load and refresh`, async (t) => {
    const active: string[] = [];
    const fixture = createForgeFixture({
      sprintKeys: active,
      requestJira(path, options, fallback) {
        if (!active.length && outcome === "unavailable" && path.includes("/search/jql") && JSON.parse(options.body).jql.includes("openSprints")) {
          return { ok: false, status: 503 };
        }
        return fallback(path, options);
      },
    });
    const plan = { id: "future", type: "Commitment", title: "Partner window", why: "Plan the next integration.", status: "Target", keys: [], workScope: "unlinked" };
    fixture.state = { revision: 1, items: [plan] };
    const { origin, session } = await openApp(t, fixture);
    const engineer = session(outcome);
    const click = (name: string) => engineer("find", "role", "button", "click", "--name", name, "--exact");
    const notice = outcome === "empty" ? "No visible active sprint work" : "Sprint data unavailable";
    async function checkFallback() {
      await engineer("wait", "--text", notice);
      const view = await engineer("snapshot");
      assert.match(view, /Partner window/i);
      assert.match(view, /Plan the next integration/);
      assert.doesNotMatch(view, /Sprint work|DEMO-2/);
    }
    await engineer("open", origin + "/?engineer&workspace");
    await checkFallback();
    await click("Active sprints");
    await checkFallback();
    await click("Entire project");
    active.push("DEMO-2");
    fixture.state = { revision: 2, items: [{ ...plan, title: "New partner window" }] };
    await click("Refresh");
    await engineer("wait", "--text", "New partner window");
    assert.doesNotMatch(await engineer("snapshot"), /Sprint work|Sprint data unavailable|No visible active/);
    await click("Active sprints");
    await engineer("wait", "--text", "DEMO-2");
    assert.doesNotMatch(await engineer("snapshot"), /New partner window/);
    active.pop();
    await click("Refresh");
    await checkFallback();
  });
}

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

for (const count of [1, 51]) {
  test(`sprint coverage is disclosed before work on ${count === 1 ? "a continuing page" : "an oversized page"}`, async (t) => {
    const issues = Array.from({ length: count }, (_, index) => ({
      key: "DEMO-" + (index + 2),
      fields: { summary: "Task " + (index + 2), status: { name: "Open" } },
    }));
    const fixture = createForgeFixture({ requestJira(path, options, fallback) {
      if (path.includes("/search/jql") && JSON.parse(options.body).jql.includes("openSprints")) {
        const page = count === 1 ? { issues, nextPageToken: "next" } : { issues, isLast: true };
        return { ok: true, json: () => page };
      }
      return fallback(path, options);
    } });
    const { origin, session } = await openApp(t, fixture);
    const engineer = session("partial-" + count);
    await engineer("open", origin + "/?engineer&workspace");
    await engineer("wait", "--text", "Sprint work");
    const view = await engineer("snapshot");
    const firstTask = view.search(/\bDEMO-2\b/);
    assert.ok(firstTask > 0);
    const notice = view.slice(0, firstTask);
    assert.match(notice, /partial|incomplete/i);
    assert.match(notice, /\b50\b/);
    assert.match(notice, count === 1 ? /\b1 issue\b/ : /\b50 issues\b/);
    assert.match(view, /Task 2\b/);
    if (count > 50) {
      assert.match(view, /\bDEMO-51\b/);
      assert.doesNotMatch(view, /\bDEMO-52\b|Task 52\b/);
    }
  });
}
