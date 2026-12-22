const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp, assertCreatedIssue }: import("./support.cts").Tools = require("./support.cts");

async function verifyProjectObjective(t: import("node:test").TestContext, workScope?: "project") {
  let foreignIssue = true;
  let lookedUpCreatedIssue = false;
  const fixture = createForgeFixture({ requestJira: (path, options, fallback) => {
    if (path.includes("/issue/23?")) {
      lookedUpCreatedIssue = true;
      if (foreignIssue) {
        return { ok: true, status: 200, json: () => ({
          id: "23", key: "OTHER-2", fields: { project: { id: "99" }, summary: "Another project", status: { name: "Open" } },
        }) };
      }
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
  t.diagnostic("Initial scope: " + await assertCreatedIssue(product, "23", "DEMO-2"));
  const beforeRefusal = structuredClone(fixture.state);
  lookedUpCreatedIssue = false;
  await product("find", "role", "button", "click", "--name", "Verify project");
  await product("wait", "[role=alert]");
  assert.ok(lookedUpCreatedIssue, "Expected Jira to look up issue 23 before refusing the wrong project");
  assert.deepEqual(fixture.state, beforeRefusal);
  t.diagnostic("Scope after refusal: " + await assertCreatedIssue(product, "23", "DEMO-2"));

  foreignIssue = false;
  lookedUpCreatedIssue = false;
  await product("find", "role", "button", "click", "--name", "Verify project");
  await product("wait", "--text", "Project context");
  assert.ok(lookedUpCreatedIssue, "Expected Jira to look up issue 23 again on retry");
  assert.deepEqual(fixture.state.items[0].keys, []);
  assert.equal(fixture.state.items[0].workScope ?? "project", "project");
  assert.equal(fixture.state.items.filter((item) => item.id === "objective").length, 1);
  assert.deepEqual(await jiraResults(), [["23"]]);

  const validation = { id: "validation", title: "Validate IDs", why: "Customers reconcile IDs across catalogs.", keys: ["DEMO-2"] };
  const logging = { id: "logging", title: "Retain audit events", why: "Support traces failed imports.", keys: ["DEMO-5"] };
  const direct = { type: "Requirement", status: "Confirmed", workScope: "linked" };
  fixture.state.items.push({ ...direct, ...validation }, { ...direct, ...logging });
  const engineer = session("engineer");
  const openAndVerifyIssue = async (key: string, expected: string, excluded: string) => {
    await engineer("open", origin + "/?engineer&issue=" + key);
    await engineer("wait", "--text", why);
    await engineer("reload");
    await engineer("wait", "--text", why);
    const ticket = await engineer("snapshot");
    assert.ok(ticket.includes(expected));
    assert.ok(!ticket.includes(excluded));
    const objective = await engineer("find", "role", "article", "text", "--name", title, "--exact");
    assert.ok(objective.includes(why));
    const metadata = objective.replace(title, "").replace(why, "");
    assert.match(metadata, /\bproject\b/i);
    const result = await fixture.call({}, { id: key }, "engineer");
    assert.deepEqual(result.items.filter(item => item.type === "Objective").map(item => [item.title, item.why, item.origin]), [[title, why, "Project"]]);
  };
  await openAndVerifyIssue("DEMO-2", validation.why, logging.why);
  await openAndVerifyIssue("DEMO-5", logging.why, validation.why);
}

test("a project-wide objective still applies to the created issue and logging after reload", { timeout: 90000 }, (t) => verifyProjectObjective(t, "project"));

test("a legacy project-wide objective with empty keys still applies to both issues after reload", { timeout: 90000 }, (t) => verifyProjectObjective(t));
