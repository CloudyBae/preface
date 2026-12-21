const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createForgeFixture } = require("../support/forge.cjs");
const { openApp } = require("./support.cjs");

test("Product confirms the new Jira link before the engineer sees its business reason", { timeout: 90000 }, async (t) => {
  const fixture = createForgeFixture();
  const title = "Audit export validation";
  const why = "The customer needs two weeks to validate the export.";
  assert.equal((await fixture.call({
    action: "save", revision: 0,
    item: { type: "Commitment", title, why, status: "Confirmed", workScope: "unlinked", keys: "" },
  })).saved, true);

  const { session, origin } = await openApp(t, fixture);
  const product = session("product");
  const engineer = session("engineer");

  await product("open", origin);
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", title);
  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  await product("wait", "--text", "Confirm new issue link");

  await engineer("open", origin + "/?engineer");
  await engineer("wait", "--text", "No context linked yet");
  assert.doesNotMatch(await engineer("snapshot"), /Audit export validation|two weeks|Create Jira issue/);

  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "--text", "DEMO-2");
  await engineer("reload");
  await engineer("wait", "--text", why);
  const ticket = await engineer("snapshot");
  assert.match(ticket, /Audit export validation/);
  assert.match(ticket, /Direct/);
  assert.doesNotMatch(ticket, /Create Jira issue|Confirm link/);
});
