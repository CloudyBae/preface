const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../../../tests/support/forge.cts").Tools = require("../../../tests/support/forge.cts");
const { openApp }: import("../../../tests/e2e/support.cts").Tools = require("../../../tests/e2e/support.cts");

async function workspace(t: import("node:test").TestContext) {
  const fixture = createForgeFixture();
  const { origin, session } = await openApp(t, fixture);
  const product = session("product");
  const engineer = session("engineer");
  const click = (name: string) => product("find", "role", "button", "click", "--name", name, "--exact");
  const fill = (label: string, value: string) => product("find", "label", label, "fill", value);
  const wait = (value: string) => product("wait", "--text", value);
  await product("open", origin);
  await product("wait", "--text", "Entire project");
  await click("Entire project");
  return { fixture, origin, engineer, product, click, fill, wait };
}

test("Product authors, edits and removes context while sprint filters out unlinked work", async (t) => {
  const { fixture, product, click, fill, wait } = await workspace(t);
  await click("+ Add context");
  await fill("Title", "Future export milestone");
  await fill("Why it matters", "Schedule customer validation.");
  await click("Save context");
  await wait("Future export milestone");
  await click("Active sprints");
  await wait("Sprint work");
  assert.doesNotMatch(await product("snapshot"), /Future export milestone/);
  await click("Entire project");
  await click("Edit");
  await fill("Why it matters", "Reserve a customer validation window.");
  await click("Save context");
  await wait("Reserve a customer validation window.");
  await product("reload");
  await product("wait", "--text", "Entire project");
  await click("Entire project");
  await wait("Reserve a customer validation window.");
  await click("Create Jira issue");
  await wait("Confirm new issue link");
  await click("Cancel");
  assert.deepEqual(fixture.state.items[0].keys, []);
  await click("Edit");
  await click("Remove…");
  await click("Confirm removal");
  await wait("Add an objective");
  await product("reload");
  await product("wait", "--text", "Entire project");
  await click("Entire project");
  assert.doesNotMatch(await product("snapshot"), /Future export milestone/);
  assert.deepEqual(fixture.state.items, []);
});

test("Product reviews a changed source and the engineer sees the acknowledged version after reload", async (t) => {
  const { fixture, origin, engineer, click, wait } = await workspace(t);
  const why = "The partner requires validated identifiers.";
  assert.equal((await fixture.call({ action: "save", revision: 0, item: {
    type: "Requirement", title: "Validate identifiers", why, keys: "DEMO-1", page: "55", status: "Confirmed",
  }})).saved, true);
  fixture.version = 12;
  await engineer("set", "viewport", "360", "700");
  await engineer("open", origin + "/?engineer");
  await engineer("wait", "--text", why);
  assert.equal((await engineer("eval", "document.documentElement.scrollWidth <= window.innerWidth")).trim(), "true");
  await engineer("press", "Tab");
  assert.match(await engineer("eval", "document.activeElement.textContent"), /Refresh/);
  await engineer("press", "Enter");
  await engineer("wait", "--text", why);
  const panel = await engineer("snapshot");
  assert.match(panel, /From DEMO-1/);
  assert.match(panel, /Source updated/);
  assert.doesNotMatch(panel, /Create Jira issue|Mark v12 reviewed/);
  await click("Refresh");
  await wait("Source updated");
  await click("Review");
  await wait("Reviewed v11");
  await click("Back");
  assert.equal(fixture.state.items[0].reviewed, 11);
  await click("Review");
  await click("Mark v12 reviewed");
  await wait("Project context");
  assert.equal(fixture.state.items[0].reviewed, 12);
  await engineer("reload");
  await engineer("wait", "--text", why);
  const updated = await engineer("snapshot");
  assert.match(updated, /Example · v12/);
  assert.doesNotMatch(updated, /Source updated/);
});
