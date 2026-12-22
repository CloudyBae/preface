const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp }: import("./support.cts").Tools = require("./support.cts");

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
  await product("wait", "--load", "networkidle");
  assert.deepEqual(fixture.state, otherEditor);
  const staleForm = await product("snapshot");
  const feedback = await product("find", "role", "alert", "text");
  assert.match(feedback, /cancel|close|exit|leave/i);
  assert.match(feedback, /refresh|reload|latest/i);
  assert.match(staleForm, /Proposed partner validation window/);
  assert.match(staleForm, /Allow three weeks for validation\./);

  await product("find", "role", "button", "click", "--name", "Cancel", "--exact");
  await product("find", "role", "button", "click", "--name", "Refresh", "--exact");
  await product("wait", "--text", "Partner release validation");
  const refreshed = await product("snapshot");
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
