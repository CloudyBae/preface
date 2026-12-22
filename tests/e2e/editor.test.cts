const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp }: import("./support.cts").Tools = require("./support.cts");

test("Product recovers a linked draft after validation failures without widening it", { timeout: 90000 }, async (t) => {
  const fixture = createForgeFixture();
  fixture.state = { revision: 3, items: [{
    id: "commitment", type: "Commitment", title: "Release validation", why: "Keep time for customer review.",
    status: "Target", date: "2027-01-08", owner: "Product", keys: ["DEMO-1"], page: "",
  }] };
  const before = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const product = session("product");
  await product("open", origin);
  await product("wait", "--text", "Release validation");
  await product("find", "role", "button", "click", "--name", "Edit", "--exact");
  let editor = await product("snapshot");
  assert.match(editor, /why.*date|date.*why/i);
  assert.match(editor, /DEMO-1/);
  assert.match(editor, /parent/i);
  assert.match(editor, /project.*visible/i);
  assert.match(editor, /numeric.*page|page.*numeric/i);
  await product("find", "label", "Title", "fill", "Updated release validation");
  await product("find", "label", "Why it matters", "fill", "Keep a full customer review window.");
  await product("find", "label", "Or external HTTPS link", "fill", "http://unsafe.example/release");
  async function checkFailure(subject: RegExp) {
    await product("find", "role", "button", "click", "--name", "Save context", "--exact");
    await product("wait", "--load", "networkidle");
    assert.deepEqual(fixture.state, before);
    assert.match(await product("find", "role", "alert", "text"), subject);
    const retained = await product("snapshot");
    assert.match(retained, /Updated release validation/);
    assert.match(retained, /Keep a full customer review window/);
  }
  await checkFailure(/https|url/i);
  await product("find", "label", "Or external HTTPS link", "fill", "https://release.example/review");
  await product("find", "label", "Jira keys or IDs, comma separated", "fill", "not-a-key");
  await checkFailure(/key|issue id/i);
  await product("find", "label", "Jira keys or IDs, comma separated", "fill", "DEMO-404");
  await checkFailure(/404|not found|access|unavailable/i);
  await product("find", "label", "Jira keys or IDs, comma separated", "fill", "DEMO-2, DEMO-2");
  await product("find", "role", "button", "click", "--name", "Save context", "--exact");
  await product("wait", "--text", "release.example");
  await product("reload");
  await product("wait", "--text", "Keep a full customer review window");
  await product("find", "role", "button", "click", "--name", "Entire project", "--exact");
  editor = await product("snapshot");
  assert.match(editor, /Updated release validation/);
  assert.match(editor, /Keep a full customer review window/);
  assert.match(editor, /release\.example/);
  assert.match(editor, /DEMO-2/);
  assert.equal(fixture.state.items[0].title, "Updated release validation");
  assert.equal(fixture.state.items[0].why, "Keep a full customer review window.");
  assert.deepEqual(fixture.state.items[0].keys, ["DEMO-2"]);
  assert.equal(fixture.state.items[0].workScope, "linked");
  assert.equal(fixture.state.items.length, 1);
  await product("find", "role", "button", "click", "--name", "Edit", "--exact");
  await product("find", "label", "Title", "fill", "Unsaved title");
  await product("find", "role", "button", "click", "--name", "Remove…", "--exact");
  editor = await product("snapshot");
  assert.match(editor, /Updated release validation/);
  assert.deepEqual(fixture.state.items.map(entry => entry.title), ["Updated release validation"]);
  await product("find", "role", "button", "click", "--name", "Confirm removal", "--exact");
  await product("wait", "--load", "networkidle");
  assert.equal(fixture.state.items.length, 0);
  await product("reload");
  await product("wait", "--load", "networkidle");
  await product("find", "role", "button", "click", "--name", "Entire project", "--exact");
  assert.doesNotMatch(await product("snapshot"), /Updated release validation/);
});
