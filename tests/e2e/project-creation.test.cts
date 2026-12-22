const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp, assertCreatedIssue }: import("./support.cts").Tools = require("./support.cts");

async function verifyProjectObjective(t: import("node:test").TestContext, workScope?: "project") {
  let foreignIssue = true;
  const fixture = createForgeFixture({ requestJira: (path, options, fallback) => {
    if (foreignIssue && path.includes("/issue/23?")) {
      return { ok: true, status: 200, json: () => ({
        id: "23", key: "OTHER-2", fields: { project: { id: "99" }, summary: "Another project", status: { name: "Open" } },
      }) };
    }
    return fallback(path, options);
  } });
  const title = workScope ? "Explicit project objective" : "Legacy project objective";
  const why = workScope ? "Preserve the explicit project background." : "Preserve the legacy project background.";
  fixture.state = { revision: 1, items: [{
    id: "objective", type: "Objective", title, why, status: "Confirmed", keys: [], page: "",
    ...(workScope ? { workScope } : {}),
  }] };
  const { session, origin } = await openApp(t, fixture);
  const product = session("product");
  const jiraResults = async () => JSON.parse(await product("eval", "JSON.parse(sessionStorage.getItem('jiraResults'))"));

  await product("open", origin);
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", title);
  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  await product("wait", "--text", "Confirm new issue link");
  assert.deepEqual(await jiraResults(), [["23"]]);
  await assertCreatedIssue(product, "23", "DEMO-2");
  assert.match(await product("get", "text", "main"), /\b(?:project[- ]wide|entire project|whole project|all (?:issues|work))\b/i);
  const beforeRefusal = structuredClone(fixture.state);
  await product("find", "role", "button", "click", "--name", "Verify project");
  await product("wait", "[role=alert]");
  assert.deepEqual(fixture.state, beforeRefusal);
  assert.match(await product("get", "text", "main"), /\b(?:project[- ]wide|entire project|whole project|all (?:issues|work))\b/i);

  foreignIssue = false;
  await product("find", "role", "button", "click", "--name", "Verify project");
  await product("wait", "--text", "Project context");
  assert.deepEqual(fixture.state.items[0].keys, []);
  assert.equal(fixture.state.items[0].workScope ?? "project", "project");
  assert.equal(fixture.state.items.filter((item) => item.id === "objective").length, 1);
  assert.deepEqual(await jiraResults(), [["23"]]);

  const engineer = session("engineer");
  const openAndVerifyIssue = async (key: string) => {
    await engineer("open", origin + "/?engineer&issue=" + key);
    await engineer("wait", "--text", why);
    await engineer("reload");
    await engineer("wait", "--text", why);
    const objective = await engineer("get", "text", `[aria-label="${title}"]`);
    assert.ok(objective.includes(why));
    assert.match(objective, /\bProject\b/);
    const result = await fixture.call({}, { id: key }, "engineer");
    assert.deepEqual(result.items.map((item) => [item.title, item.why, item.origin]), [[title, why, "Project"]]);
  };
  await openAndVerifyIssue("DEMO-2");
  await openAndVerifyIssue("DEMO-5");
}

test("a project-wide objective still applies to the created issue and logging after reload", { timeout: 90000 }, (t) => verifyProjectObjective(t, "project"));

test("a legacy project-wide objective with empty keys still applies to both issues after reload", { timeout: 90000 }, (t) => verifyProjectObjective(t));
