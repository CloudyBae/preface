const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp, waitForSnapshot }: import("./support.cts").Tools = require("./support.cts");

test("Product keeps a stale draft available while reconciling a newer saved commitment", { timeout: 90000 }, async (t) => {
  const fixture = createForgeFixture();
  const original = { type: "Commitment", title: "Partner validation window", why: "Allow two weeks for validation.", status: "Confirmed", keys: "DEMO-1" };
  assert.equal((await fixture.call({ action: "save", revision: 0, item: original })).saved, true);
  const saved = fixture.state.items[0];
  assert.ok(saved);
  const { session, origin } = await openApp(t, fixture);
  const product = session("product");
  await product("open", origin);
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", original.title);
  await product("find", "role", "button", "click", "--name", "Edit", "--exact");
  await product("find", "label", "Title", "fill", "Proposed partner validation window");
  await product("find", "label", "Why it matters", "fill", "Allow three weeks for validation.");

  assert.equal((await fixture.call({ action: "save", id: saved.id, revision: fixture.state.revision, item: {
    ...original, title: "Partner release validation", why: "Allow four weeks for validation.",
  } })).saved, true);
  const otherEditor = structuredClone(fixture.state);
  await product("find", "role", "button", "click", "--name", "Save context");
  await product("wait", "[role=alert]");
  assert.deepEqual(fixture.state, otherEditor);
  const staleForm = await product("snapshot");
  const feedback = await product("find", "role", "alert", "text");
  assert.ok(feedback.trim(), "Product needs a visible recovery message");
  t.diagnostic("Stale draft recovery guidance: " + feedback);
  assert.match(staleForm, /Proposed partner validation window/);
  assert.match(staleForm, /Allow three weeks for validation\./);

  await product("find", "role", "button", "click", "--name", "Cancel", "--exact");
  await waitForSnapshot(product, page => /button "Refresh"(?![^\n]*disabled)/u.test(page) && page.includes("Partner release validation"),
    "Cancel should restore the latest readable commitment before Product refreshes again");
  await product("find", "role", "button", "click", "--name", "Refresh", "--exact");
  const refreshed = await waitForSnapshot(product, page => page.includes("Partner release validation") && /button "Edit"(?![^\n]*disabled)/u.test(page),
    "Product can edit the current commitment once refresh completes");
  assert.match(refreshed, /Allow four weeks for validation\./);
  assert.doesNotMatch(refreshed, /Allow two weeks for validation\./);

  await product("find", "role", "button", "click", "--name", "Edit", "--exact");
  await product("find", "label", "Title", "fill", "Partner release validation with test window");
  await product("find", "label", "Why it matters", "fill", "Allow three weeks for partner validation.");
  await product("find", "role", "button", "click", "--name", "Save context");
  await product("wait", "--text", "Partner release validation with test window");
  await product("reload");
  await product("wait", "--text", "Partner release validation with test window");
  assert.equal(fixture.state.revision, otherEditor.revision + 1);
  assert.deepEqual(fixture.state.items.map(entry => entry.id), [saved.id]);
  assert.equal(fixture.state.items[0]?.title, "Partner release validation with test window");
  assert.equal(fixture.state.items[0]?.why, "Allow three weeks for partner validation.");
});

for (const action of ["Edit", "+ Add context"]) {
  test("a delayed Jira result protects a newer commitment after " + action, { timeout: 90000 }, async t => {
    await checkDelayedResult(t, action);
  });
}

async function checkDelayedResult(t: import("node:test").TestContext, action: string) {
  const fixture = createForgeFixture();
  const item = { type: "Commitment", title: "Original commitment", why: "Allow seven days.", status: "Confirmed", keys: "DEMO-1" };
  assert.equal((await fixture.call({ action: "save", item, revision: 0 })).saved, true);
  const { session, origin } = await openApp(t, fixture);
  const product = session("product");
  const click = (name: string) => product("find", "role", "button", "click", "--name", name, "--exact");
  await product("open", origin);
  await product("wait", "--text", item.title);
  await product("eval", "sessionStorage.setItem('holdIssueResult','1')");
  await click("Create Jira issue");
  await product("wait", "--fn", "!!sessionStorage.getItem('jiraResults')");
  const actions = await product("snapshot", "-i");
  const button = actions.split("\n").find(line => line.includes('button "' + action + '"'));
  const ref = button?.match(/\bref=(e\d+)/);
  if (ref && !button?.includes("disabled")) {
    await product("focus", "@" + ref[1]);
    await product("press", "Enter");
    if (/button "Save context"/.test(await product("snapshot"))) {
      await product("find", "label", "Title", "fill", "Older proposal");
      await product("find", "label", "Why it matters", "fill", "Allow five days.");
    }
  }

  const id = fixture.state.items[0].id;
  const newer = { ...item, title: "Updated commitment", why: "Allow fourteen days." };
  assert.equal((await fixture.call({ action: "save", id, revision: 1, item: newer })).saved, true);
  const stored = structuredClone(fixture.state);
  await product("eval", "window.dispatchEvent(new Event('deliverIssue'))");
  await product("wait", "--text", "Confirm link");
  await click("Confirm link");
  await product("wait", "[role=alert]");
  await click("Refresh before retry");
  await product("wait", "--text", newer.title);
  await click("Cancel");
  const canSave = /button "Save context"(?![^\n]*disabled)/;
  const afterRetry = await waitForSnapshot(product, page => canSave.test(page) ||
    (/button "Edit"/.test(page) && page.includes(newer.title)),
  "Wait for a usable editor or the refreshed commitment");
  if (canSave.test(afterRetry)) {
    await click("Save context");
    const result = await waitForSnapshot(product,
      page => /- alert\b/.test(page) || /button "Edit"/.test(page),
      "Observe the stale save result before checking storage");
    assert.deepEqual(fixture.state, stored);
    if (/button "Save context"/.test(result)) await click("Cancel");
  }
  await product("wait", "--text", newer.title);
  await click("Edit");
  const reopened = await product("snapshot");
  assert.ok(reopened.includes(newer.title) && reopened.includes(newer.why));
  assert.deepEqual(fixture.state, stored);
}
