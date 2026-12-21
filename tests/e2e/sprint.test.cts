const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { assertSprintFallback, assertSprintCoverage }: import("../support/sprint-notice.cts").NoticeChecks = require("../support/sprint-notice.cts");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp, articles }: import("./support.cts").Tools = require("./support.cts");

type Browser = ReturnType<Awaited<ReturnType<typeof openApp>>["session"]>;

async function checkSelection(browser: Browser, selected: "Active sprints" | "Entire project" = "Active sprints") {
  await browser("mouse", "move", "1", "1");
  const states = await browser("eval", `Array.from(document.querySelectorAll("button, [role=button], [role=tab]"), item => {
    const style = getComputedStyle(item);
    return [item.getAttribute("aria-label") ?? item.innerText.trim(), {
      state: item.getAttribute(item.role === "tab" ? "aria-selected" : "aria-pressed"),
      appearance: [style.background, style.color, style.fontWeight, style.border, style.boxShadow, style.textDecoration]
    }];
  })`);
  const scopes = new Map<string, { state: string | null; appearance: string[] }>(JSON.parse(states));
  const active = scopes.get("Active sprints"), project = scopes.get("Entire project");
  assert.equal(active?.state, String(selected === "Active sprints"));
  assert.equal(project?.state, String(selected === "Entire project"));
  assert.notDeepEqual(active.appearance, project.appearance);
}

function sprintTask(snapshot: string, key: string) {
  const summary = new Map([["DEMO-2", "Validate"], ["DEMO-3", "Ship"], ["DEMO-5", "Logging"]]).get(key);
  assert.ok(summary);
  const tasks = articles(snapshot).filter(task => task.content.includes(summary)).flatMap(task => task.actions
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
  await engineer("open", origin + "/?workspace");
  await engineer("wait", "--load", "networkidle");
  const initial = await engineer("snapshot");
  async function checkValidation(snapshot: string) {
    const validation = await engineer("get", "text", sprintTask(snapshot, "DEMO-2").ref);
    assert.match(validation, /Validate/);
    assert.match(validation, /\bOpen\b/);
    assert.match(validation, /Reserve two weeks for partner validation\./);
    assert.match(validation, /The epic must pass customer acceptance\./);
  }
  await checkValidation(initial);
  assert.doesNotMatch(initial, /Ship|Future client rollout/);
  await checkSelection(engineer);
  active.push(secondSprint);
  await engineer("find", "role", "button", "click", "--name", "Refresh", "--exact");
  await engineer("wait", "--load", "networkidle");
  const workspace = await engineer("snapshot");
  await checkSelection(engineer);
  await checkValidation(workspace);
  const shipping = await engineer("get", "text", sprintTask(await engineer("snapshot"), "DEMO-3").ref);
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

for (const outcome of ["empty", "unavailable"] as const) {
  test(`${outcome} sprints keep the project readable on load and refresh`, async (t) => {
    const active: string[] = [];
    const fixture = createForgeFixture({
      sprintKeys: active,
      requestJira(path, options, fallback) {
        if (!active.length && outcome === "unavailable" && path.includes("/search/jql") && /\bopenSprints\b/i.test(JSON.parse(options.body).jql)) {
          return { ok: false, status: 503 };
        }
        return fallback(path, options);
      },
    });
    const plan = { id: "future", type: "Commitment", title: "Partner window", why: "Plan the next integration.", status: "Target", keys: [], workScope: "unlinked" };
    const linked = { ...plan, id: "linked", title: "Logging rollout", why: "Meet the monitoring deadline.", keys: ["DEMO-5"], workScope: "linked" };
    fixture.state = { revision: 1, items: [plan, linked] };
    const { origin, session } = await openApp(t, fixture);
    const engineer = session(outcome);
    const click = (name: string) => engineer("find", "role", "button", "click", "--name", name, "--exact");
    async function checkFallback() {
      await engineer("wait", "--load", "networkidle");
      const view = await engineer("snapshot");
      await checkSelection(engineer, "Entire project");
      const notices = await engineer("find", "role", "status", "text", "--name", "Sprint results", "--exact");
      assertSprintFallback(notices, outcome);
      assert.ok(view.includes(fixture.state.items[0].title), view);
      assert.match(view, /Plan the next integration/);
      assert.ok(view.includes(linked.title) && view.includes(linked.why), view);
      assert.match(view, /DEMO-5/);
      assert.doesNotMatch(view, /DEMO-2/);
    }
    await engineer("open", origin + "/?workspace");
    await checkFallback();
    await click("Active sprints");
    await checkFallback();
    await click("Entire project");
    active.push("DEMO-2");
    fixture.state = { revision: 2, items: [{ ...plan, title: "New partner window" }, linked] };
    await click("Refresh");
    await engineer("wait", "--text", "New partner window");
    const recovered = await engineer("snapshot");
    await checkSelection(engineer, "Entire project");
    assert.doesNotMatch(recovered, /status "Sprint results"/);
    assert.doesNotMatch(recovered, /DEMO-2/);
    await click("Active sprints");
    await engineer("wait", "--text", "DEMO-2");
    await checkSelection(engineer);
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
    { id: "goal", type: "Objective", title: "Sprint readiness", why: "Prepare accounts for validation.", status: "Confirmed", keys: [], workScope: "project", page: "" },
    { id: "source", type: "Decision", title: "Partner sign-off", why: "Obtain customer sign-off before release.", status: "Confirmed", keys: ["DEMO-1"], workScope: "linked", page: "55" },
    { id: "visible", type: "Requirement", title: "Release evidence", why: "Keep signed validation results with the release.", status: "Confirmed", keys: ["DEMO-2"], workScope: "linked", page: "" },
  ] };
  const { origin, session } = await openApp(t, fixture);
  const engineer = session("source-outage");
  await engineer("open", origin + "/?workspace");
  await engineer("wait", "--load", "networkidle");
  const workspace = await engineer("get", "text", sprintTask(await engineer("snapshot"), "DEMO-2").ref);
  assert.match(workspace, /source.*(?:unavailable|cannot|failed|could not)/i);
  const screen = await engineer("snapshot");
  assert.doesNotMatch(screen, /Partner sign-off|Obtain customer sign-off/);
  assert.match(screen, /Prepare accounts for validation/);
  assert.match(workspace, /Keep signed validation results with the release\./);
  const onlyProtected = await engineer("get", "text", sprintTask(await engineer("snapshot"), "DEMO-3").ref);
  assert.match(onlyProtected, /source.*(?:unavailable|cannot|failed|could not)/i);
  assert.doesNotMatch(onlyProtected, /No linked rationale yet|Keep signed validation/);
  const unrelated = await engineer("get", "text", sprintTask(await engineer("snapshot"), "DEMO-5").ref);
  assert.match(unrelated, /Logging/);
  assert.match(unrelated, /no (?:linked |ticket-specific )?(?:rationale|reason|context)/i);
  assert.doesNotMatch(unrelated, /Prepare accounts for validation/);
  assert.doesNotMatch(unrelated, /source.*(?:unavailable|cannot|failed|could not)|Keep signed validation|Partner sign-off/i);
});

function coverageBeforeTasks() {
  const notice = document.querySelector('[aria-label="Sprint results"]');
  if (!notice?.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
  const box = notice.getBoundingClientRect();
  const tasks = Array.from(document.querySelectorAll('button, a, [role="link"], [role="button"]'))
    .filter(item => /\bDEMO-\d+\b/.test(item.getAttribute("aria-label") ?? item.textContent ?? ""));
  return box.width > 0 && box.height > 0 && tasks.length > 0 &&
    tasks.every(item => box.bottom <= item.getBoundingClientRect().top);
}

for (const [count, kind] of [[1, "continuing"], [50, "complete"], [51, "oversized"]] as const) {
  test(`sprint coverage is disclosed before work (${kind} page)`, async (t) => {
    const issues = Array.from({ length: count }, (_, index) => ({
      key: "DEMO-" + (index + 2),
      fields: { summary: "Task " + (index + 2), status: { name: "Open" } },
    }));
    const fixture = createForgeFixture({ requestJira(path, options, fallback) {
      if (path.includes("/search/jql") && /\bopenSprints\b/i.test(JSON.parse(options.body).jql)) {
        const { maxResults = 50 }: { maxResults?: number } = JSON.parse(options.body);
        const page = kind === "oversized" ? { issues, isLast: true }
          : kind === "continuing" ? { issues, nextPageToken: "next" }
          : { issues: issues.slice(0, maxResults), isLast: maxResults >= count };
        return { ok: true, json: () => page };
      }
      return fallback(path, options);
    } });
    const { origin, session } = await openApp(t, fixture);
    const engineer = session("partial-" + count);
    await engineer("open", origin + "/?workspace");
    await engineer("wait", "--load", "networkidle");
    const view = await engineer("snapshot");
    const keys = articles(view).flatMap(card => card.actions.flatMap(action => action.name.match(/\bDEMO-\d+\b/g) ?? []));
    const expected = issues.slice(0, 50).map(issue => issue.key);
    assert.deepEqual(keys.toSorted(), expected.toSorted());
    const status = /status "Sprint results"/;
    if (kind === "complete") {
      assert.doesNotMatch(view, status);
      assert.doesNotMatch(view, /partial|incomplete/i);
      return;
    }
    async function checkCoverage(snapshot: string) {
      const first = snapshot.search(/\bDEMO-\d+\b/);
      assert.ok(first > 0, snapshot);
      assert.match(snapshot.slice(0, first), status);
      const notice = await engineer("find", "role", "status", "text", "--name", "Sprint results", "--exact");
      assertSprintCoverage(notice, expected.length);
      assert.equal(JSON.parse(await engineer("eval", "(" + coverageBeforeTasks.toString() + ")()")), true, notice);
    }
    await checkCoverage(view);
    await engineer("find", "role", "button", "click", "--name", "Entire project", "--exact");
    await checkSelection(engineer, "Entire project");
    const project = await engineer("snapshot");
    assert.doesNotMatch(project, status);
    assert.doesNotMatch(await engineer("get", "text", "body"), /\b(?:partial|incomplete|truncated)\b|\b\d+ (?:sprint )?issues?\b/i);
    assert.doesNotMatch(project, /\bDEMO-\d+\b/);
    await engineer("find", "role", "button", "click", "--name", "Active sprints", "--exact");
    await checkSelection(engineer);
    await checkCoverage(await engineer("snapshot"));
  });
}
