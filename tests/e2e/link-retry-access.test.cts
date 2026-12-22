const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { assertCreatedIssue, jiraResults, openApp, waitForSnapshot }: import("./support.cts").Tools = require("./support.cts");

const title = "Private dependency decision";
const privateDetails = /Private dependency decision|Restricted customer rationale|Example|v11/u;
const enabledConfirm = /button "Confirm link"(?![^\n]*disabled)/u;

for (const failure of ["lookup", "before", "after"] as const) {
  test(`A page access change during failed link confirmation (${failure}) hides details until recovery`, { timeout: 90_000 }, async t => {
    let failLookup = false;
    const fixture = createForgeFixture({ requestJira(path, options, fallback) {
      if (failLookup && path.includes("/issue/24?")) {
        fixture.version = null;
        return { ok: false, status: 404 };
      }
      return fallback(path, options);
    } });
    fixture.state = { revision: 1, items: [{
      id: "decision", type: "Decision", title, why: "Restricted customer rationale.",
      status: "Confirmed", workScope: "linked", keys: ["DEMO-1"], page: "55", reviewed: 11,
    }] };
    const initial = structuredClone(fixture.state);
    const { origin, session } = await openApp(t, fixture);
    const product = session(`revoked-link-${failure}`);
    const click = (name: string) => product("find", "role", "button", "click", "--name", name, "--exact");
    await product("open", origin);
    await product("wait", "--text", title);
    await product("eval", "sessionStorage.setItem('createdIssueId', '24')");
    await click("Create Jira issue");
    await product("wait", "--text", "Confirm new issue link");
    await product("wait", "--text", title);
    await assertCreatedIssue(product, "24", "DEMO-3");

    if (failure === "lookup") {
      failLookup = true;
    } else {
      let nextWrite: typeof fixture.failNextWrite = failure;
      Object.defineProperty(fixture, "failNextWrite", {
        get: () => nextWrite,
        set: (value: typeof fixture.failNextWrite) => {
          nextWrite = value;
          if (value === undefined) fixture.version = null;
        },
      });
    }
    await click("Confirm link");
    await product("wait", "[role=alert]");
    const refused = await product("snapshot");
    assert.doesNotMatch(refused, privateDetails);
    assert.doesNotMatch(refused, enabledConfirm);
    assert.match(refused, /button "Refresh before retry"/u);
    assert.match(refused, /button "Cancel"/u);
    await assertCreatedIssue(product, "24", "DEMO-3");
    assert.deepEqual(await jiraResults(product), [["24"]]);
    assert.equal(fixture.writeAttempts, failure === "lookup" ? 0 : 1);
    const associated = { revision: 2, items: [{ ...initial.items[0], keys: ["DEMO-1", "DEMO-3"] }] };
    assert.deepEqual(fixture.state, failure === "after" ? associated : initial);

    fixture.version = 11;
    failLookup = false;
    if (failure === "lookup") {
      fixture.admin = false;
      await click("Refresh before retry");
      const readOnly = await waitForSnapshot(product,
        page => !/alert/u.test(page) && /button "Refresh before retry"(?![^\n]*disabled)/u.test(page),
        "A non-admin refresh must leave the pending confirmation open");
      assert.doesNotMatch(readOnly, privateDetails);
      assert.doesNotMatch(readOnly, enabledConfirm);
      assert.match(readOnly, /button "Cancel"/u);
      await assertCreatedIssue(product, "24", "DEMO-3");
      fixture.admin = true;
    }
    const attempts = fixture.writeAttempts;
    await click("Refresh before retry");
    await product("wait", "--text", title);
    assert.match(await product("snapshot"), enabledConfirm);
    await assertCreatedIssue(product, "24", "DEMO-3");
    await click("Confirm link");
    await product("wait", "--text", "Project context");
    assert.doesNotMatch(await product("snapshot"), /Confirm new issue link/u);
    assert.deepEqual(await jiraResults(product), [["24"]]);
    assert.equal(fixture.writeAttempts - attempts, failure === "after" ? 0 : 1);
    assert.deepEqual(fixture.state, associated);
  });
}
