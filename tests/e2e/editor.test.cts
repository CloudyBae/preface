const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { articleActions, openApp }: import("./support.cts").Tools = require("./support.cts");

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
  assert.match(editor, /DEMO-1/);
  await product("find", "label", "Title", "fill", "Updated release validation");
  const overlong = "Keep a full customer review window.".padEnd(400, "x") + "Z";
  await product("find", "label", "Why it matters", "fill", "");
  await product("keyboard", "inserttext", overlong);
  assert.equal((await product("get", "value", ":focus")).trim(), overlong);
  await checkFailure(/long|400|limit/i);
  await product("find", "label", "Why it matters", "click");
  assert.equal((await product("get", "value", ":focus")).trim(), overlong);
  await product("find", "label", "Why it matters", "fill", "Keep a full customer review window.");
  await product("find", "label", "Or external HTTPS link", "fill", "http://unsafe.example/release");
  async function checkFailure(subject: RegExp, keys = "DEMO-1") {
    await product("find", "role", "button", "click", "--name", "Save context", "--exact");
    await product("wait", "[role=alert]");
    assert.deepEqual(fixture.state, before);
    assert.match(await product("find", "role", "alert", "text"), subject);
    const retained = await product("snapshot");
    assert.match(retained, /Updated release validation/);
    assert.match(retained, /Keep a full customer review window/);
    await product("find", "label", "Jira keys or IDs, comma separated", "click");
    assert.equal((await product("get", "value", ":focus")).trim(), keys);
  }
  await checkFailure(/https|url/i);
  await product("find", "label", "Or external HTTPS link", "fill", "https://release.example/review");
  await product("find", "label", "Jira keys or IDs, comma separated", "fill", "not-a-key");
  await checkFailure(/key|issue id/i, "not-a-key");
  await product("find", "label", "Jira keys or IDs, comma separated", "fill", "DEMO-404");
  await checkFailure(/404|not found|access|unavailable/i, "DEMO-404");
  await product("find", "label", "Jira keys or IDs, comma separated", "fill", "DEMO-2, DEMO-2");
  const save = fixture.call;
  const hold = Promise.withResolvers<void>();
  t.mock.method(fixture, "call", async (...args: Parameters<typeof save>) => {
    await hold.promise;
    return save(...args);
  }, { times: 1 });
  try {
    await product("find", "role", "button", "click", "--name", "Save context", "--exact");
    const pending = await product("snapshot", "-i");
    const reason = pending.match(/- textbox "Why it matters"[^\n]*\bref=(e\d+)/);
    assert.ok(reason, pending);
    const field = "@" + reason[1];
    await product("focus", field);
    await product("keyboard", "inserttext", "Extra detail during the save.");
    assert.equal((await product("get", "value", field)).trim(), "Keep a full customer review window.");
    const scope = pending.match(/- combobox "Applies to"[^\n]*\bref=(e\d+)/);
    assert.ok(scope, pending);
    const selector = "@" + scope[1];
    const submitted = await product("get", "value", selector);
    await product("focus", selector);
    await product("press", "e");
    assert.equal(await product("get", "value", selector), submitted);
  } finally {
    hold.resolve();
  }
  await product("wait", "--text", "Refresh");
  await product("wait", "--text", "Keep a full customer review window");
  await product("reload");
  await product("wait", "--text", "Keep a full customer review window");
  await product("find", "role", "button", "click", "--name", "Entire project", "--exact");
  editor = await product("snapshot");
  assert.match(editor, /Updated release validation/);
  assert.match(editor, /Keep a full customer review window/);
  assert.match(editor, /DEMO-2/);
  const correctedUrl = "https://release.example/review";
  assert.equal(fixture.state.items.length, 1);
  assert.deepEqual(fixture.state.items[0].keys, ["DEMO-2"]);
  const { id, type, status, date, owner } = before.items[0];
  assert.partialDeepStrictEqual(fixture.state.items[0], {
    id, type, status, date, owner, title: "Updated release validation", why: "Keep a full customer review window.",
    workScope: "linked", url: correctedUrl,
  });
  const engineer = session("engineer");
  await engineer("open", origin + "/?engineer&issue=DEMO-2");
  await engineer("wait", "--text", "Keep a full customer review window");
  const references = articleActions(await engineer("snapshot"), "Updated release validation");
  const source = references.find(action => !/\bDEMO-2\b/.test(action.name));
  assert.ok(source);
  await engineer("click", source.ref);
  assert.equal((await engineer("get", "text", "#bridge-destination")).trim(), correctedUrl);
  await product("find", "role", "button", "click", "--name", "Edit", "--exact");
  await product("find", "label", "Title", "fill", "Unsaved title");
  await product("find", "role", "button", "click", "--name", "Remove…", "--exact");
  editor = await product("snapshot");
  assert.match(editor, /Updated release validation/);
  assert.deepEqual(fixture.state.items.map(entry => entry.title), ["Updated release validation"]);
  await product("find", "role", "button", "click", "--name", "Confirm removal", "--exact");
  await product("wait", "--text", "Refresh");
  assert.equal(fixture.state.items.length, 0);
  await product("reload");
  await product("wait", "--text", "Refresh");
  await product("find", "role", "button", "click", "--name", "Entire project", "--exact");
  assert.doesNotMatch(await product("snapshot"), /Updated release validation/);
});

test("Product can widen a recovered unlinked objective after fixing invalid input", { timeout: 90000 }, async (t) => {
  const fixture = createForgeFixture();
  const { origin, session } = await openApp(t, fixture);
  const product = session("product");
  const engineer = session("engineer");
  const title = "Improve first-run setup";
  const why = "A clear setup path helps new teams reach their first result.";

  await product("open", origin);
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("find", "role", "button", "click", "--name", "Add context");
  await product("find", "label", "Title", "fill", title);
  await product("find", "label", "Why it matters", "fill", why);
  await product("find", "role", "button", "click", "--name", "Save context", "--exact");
  await product("wait", "--text", "Refresh");
  await product("wait", "--text", title);
  await product("wait", "--text", "Edit");
  assert.equal(fixture.state.items.length, 1);
  assert.equal(fixture.state.items[0].workScope, "unlinked");
  const savedId = fixture.state.items[0].id;

  await engineer("open", origin + "?engineer=1&issue=23");
  await engineer("wait", "--text", "Why this matters");
  await engineer("wait", "--load", "networkidle");
  async function checkUnlinked() {
    const panel = await engineer("get", "text", "main");
    assert.ok(!panel.includes(title) && !panel.includes(why));
  }
  await checkUnlinked();

  const beforeRejectedSave = structuredClone(fixture.state);
  await product("find", "role", "button", "click", "--name", "Edit", "--exact");
  await product("find", "label", "Applies to", "click");
  await product("select", ":focus", "--by", "label", "Entire project");
  await product("find", "label", "Or external HTTPS link", "fill", "http://unsafe.example/setup");
  await product("find", "role", "button", "click", "--name", "Save context", "--exact");
  await product("wait", "[role=alert]");
  assert.deepEqual(fixture.state, beforeRejectedSave);
  assert.match(await product("find", "role", "alert", "text"), /https|url/i);
  assert.ok((await product("snapshot")).includes(title));
  await engineer("find", "role", "button", "click", "--name", "Refresh");
  await engineer("wait", "--load", "networkidle");
  await checkUnlinked();

  await product("find", "label", "Or external HTTPS link", "fill", "https://example.com/setup");
  await product("find", "role", "button", "click", "--name", "Save context", "--exact");
  await product("wait", "--text", "Refresh");
  await product("wait", "--text", title);
  await product("wait", "--text", "Edit");
  assert.deepEqual(fixture.state.items.map((item) => item.id), [savedId]);
  assert.equal(fixture.state.items[0].workScope, "project");
  await engineer("find", "role", "button", "click", "--name", "Refresh");
  await engineer("wait", "--load", "networkidle");
  await engineer("wait", "--text", title);
  const background = await engineer("find", "role", "article", "text", "--name", title, "--exact");
  assert.match(background.replace(title, "").replace(why, ""), /\bproject\b/i);
  assert.ok(background.includes(why));
});
