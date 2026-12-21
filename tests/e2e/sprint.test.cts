const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp, articles }: import("./support.cts").Tools = require("./support.cts");

type Browser = ReturnType<Awaited<ReturnType<typeof openApp>>["session"]>;

async function checkSelection(browser: Browser) {
  const selected = await browser("eval", "Array.from(document.querySelectorAll('[aria-pressed=true], [aria-selected=true]'), item => item.innerText.trim())");
  assert.deepEqual(JSON.parse(selected).filter((label: string) => label === "Active sprints" || label === "Entire project"), ["Active sprints"]);
}

function sprintTask(snapshot: string, key: string) {
  const section = snapshot.split(/- heading "[^"]*\bsprints?\b[^"]*"[^\n]*/i)[1]?.split(/- heading [^\n]*\[level=2\b/)[0];
  assert.ok(section, snapshot);
  const tasks = articles(section).flatMap(task => task.actions
    .filter(action => action.name.split(/[^\w-]+/).includes(key))
    .map(action => ({ ref: task.ref, link: action.ref })));
  assert.equal(tasks.length, 1, snapshot);
  return tasks[0];
}

test("active sprint reasons stay scoped, distinct and navigable", { timeout: 90000 }, async (t) => {
  const firstSprint = ["DEMO-2"], secondSprint = ["DEMO-3"];
  const active = [firstSprint];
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
  await checkSelection(engineer);
  active.push(secondSprint);
  await engineer("find", "role", "button", "click", "--name", "Refresh", "--exact");
  await engineer("wait", "--load", "networkidle");
  const workspace = await engineer("snapshot");
  assert.match(workspace, /Ship/);
  await checkSelection(engineer);
  const validation = await engineer("get", "text", sprintTask(await engineer("snapshot"), "DEMO-2").ref);
  const shipping = await engineer("get", "text", sprintTask(await engineer("snapshot"), "DEMO-3").ref);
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
    await engineer("click", sprintTask(tree, key).link);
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
  const fixture = createForgeFixture({ sprintKeys: ["DEMO-2", "DEMO-3", "DEMO-5"] });
  fixture.sourceFailure = "server";
  fixture.state = { revision: 1, items: [
    { id: "source", type: "Decision", title: "Partner sign-off", why: "Obtain customer sign-off before release.", status: "Confirmed", keys: ["DEMO-1"], workScope: "linked", page: "55" },
    { id: "visible", type: "Requirement", title: "Release evidence", why: "Keep signed validation results with the release.", status: "Confirmed", keys: ["DEMO-2"], workScope: "linked", page: "" },
  ] };
  const { origin, session } = await openApp(t, fixture);
  const engineer = session("source-outage");
  await engineer("open", origin + "/?engineer&workspace");
  await engineer("wait", "--load", "networkidle");
  const workspace = await engineer("get", "text", sprintTask(await engineer("snapshot"), "DEMO-2").ref);
  assert.match(workspace, /source.*(?:unavailable|cannot|failed|could not)/i);
  assert.doesNotMatch(await engineer("snapshot"), /Partner sign-off|Obtain customer sign-off/);
  assert.match(workspace, /Keep signed validation results with the release\./);
  const onlyProtected = await engineer("get", "text", sprintTask(await engineer("snapshot"), "DEMO-3").ref);
  assert.match(onlyProtected, /source.*(?:unavailable|cannot|failed|could not)/i);
  assert.doesNotMatch(onlyProtected, /No linked rationale yet|Keep signed validation/);
  const unrelated = await engineer("get", "text", sprintTask(await engineer("snapshot"), "DEMO-5").ref);
  assert.match(unrelated, /Logging/);
  assert.doesNotMatch(unrelated, /source.*(?:unavailable|cannot|failed|could not)|Keep signed validation|Partner sign-off/i);
});
