const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { acknowledgment, articles, openApp, warningAction, waitForReview, waitForSnapshot }: import("./support.cts").Tools = require("./support.cts");

test("a refused source review clears the cached review and offers safe recovery", { timeout: 90000 }, async t => {
  const fixture = createForgeFixture();
  fixture.version = 12;
  fixture.state = { revision: 1, items: [
    { id: "decision", type: "Decision", title: "Restricted decision", why: "Private review detail.", status: "Confirmed", keys: ["DEMO-1"], reviewed: 11, page: "55" },
  ] };
  const initial = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const product = session("refused-review");
  await product("open", origin + "/?issue=DEMO-1");
  await product("wait", "--text", "Restricted decision");
  const action = warningAction(await product("snapshot"), "Restricted decision");
  assert.ok(action);
  await product("click", action.ref);
  const review = await waitForReview(product, "Restricted decision");
  const confirm = acknowledgment(review, fixture.version);
  assert.ok(confirm);
  fixture.version = null;
  await product("click", confirm);
  await product("wait", "[role=alert]");
  const refused = await product("snapshot");
  assert.doesNotMatch(refused, /Restricted decision|Private review detail|Example|\bv1[12]\b|Create Jira issue|Open Confluence/iu);
  assert.match(refused, /button "Retry"/u);
  assert.deepEqual(fixture.state, initial);
  await product("find", "role", "button", "click", "--name", "Retry");
  await product("wait", "--text", "Source unavailable");
  assert.doesNotMatch(await product("snapshot"), /Restricted decision|Private review detail|Example|Open Confluence/iu);
  fixture.version = 13;
  await product("find", "role", "button", "click", "--name", "Refresh");
  await product("wait", "--text", "Restricted decision");
  assert.ok(warningAction(await product("snapshot"), "Restricted decision"));
  assert.deepEqual(fixture.state, initial);
});

async function refusedEditor(action: "save" | "remove", t: import("node:test").TestContext) {
  const fixture = createForgeFixture();
  fixture.version = 12;
  fixture.state = { revision: 1, items: [
    { id: "decision", type: "Decision", title: "Restricted editor record", why: "Private editor detail.", status: "Confirmed", keys: [], workScope: "project", reviewed: 11, page: "55" },
  ] };
  const initial = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const product = session("product");
  await product("open", origin + "/");
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", "Restricted editor record");
  await product("find", "role", "button", "click", "--name", "Edit", "--exact");
  if (action === "save") {
    await product("find", "label", "Title", "fill", "Private proposed edit");
  } else {
    await product("find", "role", "button", "click", "--name", "Remove…", "--exact");
  }
  fixture.version = null;
  await product("find", "role", "button", "click", "--name", action === "save" ? "Save context" : "Confirm removal", "--exact");
  await product("wait", "[role=alert]");
  const refused = await product("snapshot");
  assert.doesNotMatch(refused, /Restricted editor record|Private editor detail|Private proposed edit|Example|Confirm removal|Save context/iu);
  assert.match(refused, /button "Retry"/u);
  assert.deepEqual(fixture.state, initial);
  fixture.version = 13;
  await product("find", "role", "button", "click", "--name", "Retry");
  await product("wait", "--text", "Restricted editor record");
  assert.ok(warningAction(await product("snapshot"), "Restricted editor record"));
  assert.deepEqual(fixture.state, initial);
}

test("a refused save discards the protected editor and offers retry", { timeout: 90000 }, async t => {
  await refusedEditor("save", t);
});

test("a refused removal discards the protected editor and offers retry", { timeout: 90000 }, async t => {
  await refusedEditor("remove", t);
});

test("a save without a verified caller clears the editor and retry only reads", { timeout: 90000 }, async t => {
  const fixture = createForgeFixture();
  fixture.state = { revision: 1, items: [
    { id: "decision", type: "Decision", title: "Restricted editor record", why: "Private editor detail.", status: "Confirmed", keys: [], workScope: "project", page: "55", reviewed: 10 },
  ] };
  const initial = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const product = session("unverified-save");
  await product("open", origin + "/");
  await product("wait", "--text", "Restricted editor record");
  await product("find", "role", "button", "click", "--name", "Edit", "--exact");
  await product("find", "label", "Title", "fill", "Private proposed edit");

  const requests: unknown[] = [];
  let callerLost = true;
  fixture.call = new Proxy(fixture.call, {
    apply(target, receiver, args: Parameters<typeof fixture.call>) {
      requests.push(args[0]?.action);
      const [payload, issue, caller] = args;
      return Reflect.apply(target, receiver, [payload, issue, callerLost ? "" : caller]);
    },
  });
  await product("find", "role", "button", "click", "--name", "Save context", "--exact");
  await product("wait", "[role=alert]");
  const refused = await product("snapshot");
  assert.doesNotMatch(refused, /Restricted editor record|Private editor detail|Private proposed edit|Example|Save context/iu);
  assert.match(refused, /button "Retry"/u);
  assert.deepEqual(fixture.state, initial);
  callerLost = false;
  await product("find", "role", "button", "click", "--name", "Retry");
  await product("wait", "--text", "Restricted editor record");
  assert.deepEqual(requests.filter(action => action !== "load"), ["save"]);
  assert.equal(fixture.writeAttempts, 0);
  assert.deepEqual(fixture.state, initial);
});

for (const [keys, missingId] of [["21", false], ["999, 21", false], ["21", true]] as const) {
  test("a refused retained numeric Jira ID clears protected data for " + (missingId ? "an inaccessible key-only identity" : keys), { timeout: 90000 }, async t => {
    let denyNumeric = false;
    let denyOriginal = false;
    const fixture = createForgeFixture({ requestJira: (path, options, fallback) => {
      if (missingId && denyOriginal && path.includes("/issue/DEMO-1?")) return { ok: false, status: 404 };
      if (denyNumeric && path.includes("/issue/21?")) {
        denyOriginal = missingId;
        return { ok: false, status: 404 };
      }
      if (missingId && path.includes("/issue/DEMO-1?")) return {
        ok: true,
        json: () => ({ key: "DEMO-1", fields: { project: { id: "12" }, summary: "Epic" } }),
      };
      return fallback(path, options);
    } });
    fixture.state = { revision: 1, items: [
      { id: "decision", type: "Decision", title: "Restricted numeric record", why: "Private numeric rationale.", status: "Confirmed", keys: ["DEMO-1"], workScope: "linked", page: "55", reviewed: 10 },
    ] };
    const initial = structuredClone(fixture.state);
    const { origin, session } = await openApp(t, fixture);
    const product = session("numeric-refusal");
    await product("open", origin + "/");
    await product("wait", "--text", "Restricted numeric record");
    await product("find", "role", "button", "click", "--name", "Edit", "--exact");
    await product("find", "label", "Jira keys or IDs, comma separated", "fill", keys);
    denyNumeric = true;
    await product("find", "role", "button", "click", "--name", "Save context", "--exact");
    await product("wait", "[role=alert]");
    const refused = await product("snapshot");
    assert.doesNotMatch(refused, /Restricted numeric record|Private numeric rationale|DEMO-1|999|Save context/iu);
    assert.match(refused, /button "Retry"/u);
    assert.deepEqual(fixture.state, initial);
  });
}

test("an unknown proposed numeric Jira ID keeps the readable draft", { timeout: 90000 }, async t => {
  const fixture = createForgeFixture({ requestJira: (path, options, fallback) =>
    path.includes("/issue/DEMO-1?")
      ? { ok: true, json: () => ({ key: "DEMO-1", fields: { project: { id: "12" }, summary: "Epic" } }) }
      : fallback(path, options),
  });
  fixture.state = { revision: 1, items: [
    { id: "decision", type: "Decision", title: "Visible commitment", why: "Shown before the edit.", status: "Confirmed", keys: ["DEMO-1"], workScope: "linked" },
  ] };
  const initial = structuredClone(fixture.state);
  const { origin, session } = await openApp(t, fixture);
  const product = session("unknown-numeric-draft");
  await product("open", origin + "/");
  await product("wait", "--text", "Visible commitment");
  await product("find", "role", "button", "click", "--name", "Edit", "--exact");
  await product("find", "label", "Jira keys or IDs, comma separated", "fill", "999");
  await product("find", "label", "Title", "fill", "Proposed commitment");
  await product("find", "role", "button", "click", "--name", "Save context", "--exact");
  await product("wait", "[role=alert]");
  const draft = await product("snapshot");
  assert.match(draft, /Proposed commitment/u);
  assert.match(draft, /textbox "Why it matters"/u);
  assert.match(draft, /button "Cancel"/u);
  assert.deepEqual(fixture.state, initial);
});

for (const action of ["save", "remove"] as const) {
  test("a dropped " + action + " response clears protected data without replay", { timeout: 90000 }, async t => {
    const fixture = createForgeFixture();
    fixture.state = { revision: 1, items: [
      { id: "decision", type: "Decision", title: "Restricted editor record", why: "Private editor detail.", status: "Confirmed", keys: [], workScope: "project", page: "55", reviewed: 10 },
    ] };
    const { origin, session } = await openApp(t, fixture);
    const product = session("dropped-write");
    await product("open", origin + "/");
    await product("wait", "--text", "Restricted editor record");
    await product("find", "role", "button", "click", "--name", "Edit", "--exact");
    if (action === "save") await product("find", "label", "Title", "fill", "Private proposed edit");
    else await product("find", "role", "button", "click", "--name", "Remove…", "--exact");
    const requests: unknown[] = [];
    fixture.call = new Proxy(fixture.call, {
      async apply(target, receiver, args: Parameters<typeof fixture.call>) {
        requests.push(args[0]?.action);
        const result = await Reflect.apply(target, receiver, args);
        if (args[0]?.action === action) {
          fixture.version = null;
          throw new Error("Bridge disconnected after the change");
        }
        return result;
      },
    });
    await product("find", "role", "button", "click", "--name", action === "save" ? "Save context" : "Confirm removal", "--exact");
    const refused = await waitForSnapshot(product, page => /- alert\b/u.test(page), "Expected the dropped mutation response to show recovery feedback");
    const protectedDetails = /Restricted editor record|Private editor detail|Private proposed edit|Bridge disconnected|Confirm removal|Save context|Example/iu;
    assert.doesNotMatch(refused, protectedDetails);
    assert.deepEqual([...refused.matchAll(/- (?:button|link) "([^"]*)"/gu)].map(match => match[1]), ["Retry"]);
    assert.equal(fixture.writeAttempts, 1);
    const persisted = structuredClone(fixture.state);
    assert.equal(persisted.revision, 2);
    if (action === "save") assert.deepEqual(persisted.items.map(item => [item.id, item.title]), [["decision", "Private proposed edit"]]);
    else assert.deepEqual(persisted.items, []);
    await product("find", "role", "button", "click", "--name", "Retry");
    const loaded = await waitForSnapshot(product, page => /button "Refresh"(?![^\n]*disabled)/u.test(page), "Expected Retry to finish reading the workspace");
    assert.doesNotMatch(loaded, protectedDetails);
    assert.equal(articles(loaded).filter(article => /\bDecision\b/u.test(article.content)).length, action === "save" ? 1 : 0);
    assert.ok(requests.includes("load"));
    assert.deepEqual(requests.filter(request => request !== "load"), [action]);
    assert.equal(fixture.writeAttempts, 1);
    assert.deepEqual(fixture.state, persisted);
  });
}

test("a stale save refuses when its previously shown page lost access", { timeout: 90000 }, async t => {
  const fixture = createForgeFixture();
  fixture.state = { revision: 1, items: [
    { id: "decision", type: "Decision", title: "Visible commitment", why: "Shown before the edit.", status: "Confirmed", keys: [], workScope: "project", reviewed: 11, page: "55" },
  ] };
  const { origin, session } = await openApp(t, fixture);
  const product = session("product");
  await product("open", origin + "/");
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", "Visible commitment");
  await product("find", "role", "button", "click", "--name", "Edit", "--exact");
  await product("find", "label", "Title", "fill", "Proposed commitment");
  fixture.state = { revision: 2, items: [
    { ...fixture.state.items[0], title: "Newer commitment", page: undefined },
  ] };
  fixture.version = null;
  const newer = structuredClone(fixture.state);
  await product("find", "role", "button", "click", "--name", "Save context", "--exact");
  await product("wait", "[role=alert]");
  const refused = await product("snapshot");
  assert.doesNotMatch(refused, /Visible commitment|Shown before the edit|Proposed commitment|Example/iu);
  assert.match(refused, /button "Retry"/u);
  assert.deepEqual(fixture.state, newer);
});

test("a stale save with a readable detached page keeps the draft available", { timeout: 90000 }, async t => {
  const fixture = createForgeFixture();
  fixture.state = { revision: 1, items: [
    { id: "decision", type: "Decision", title: "Visible commitment", why: "Shown before the edit.", status: "Confirmed", keys: [], workScope: "project", reviewed: 11, page: "55" },
  ] };
  const { origin, session } = await openApp(t, fixture);
  const product = session("product");
  await product("open", origin + "/");
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", "Visible commitment");
  await product("find", "role", "button", "click", "--name", "Edit", "--exact");
  await product("find", "label", "Title", "fill", "Proposed commitment");
  fixture.state = { revision: 2, items: [
    { ...fixture.state.items[0], title: "Newer commitment", page: undefined },
  ] };
  const newer = structuredClone(fixture.state);
  await product("find", "role", "button", "click", "--name", "Save context", "--exact");
  await product("wait", "[role=alert]");
  const staleForm = await product("snapshot");
  assert.match(staleForm, /Proposed commitment/u);
  assert.match(staleForm, /textbox "Why it matters"/u);
  assert.match(staleForm, /button "Cancel"/u);
  assert.deepEqual(fixture.state, newer);
});

test("a stale review refuses when its previously shown Jira link lost access", { timeout: 90000 }, async t => {
  let denied = false;
  const fixture = createForgeFixture({ requestJira: (path, options, fallback) =>
    denied && path.includes("/issue/DEMO-1") ? { ok: false, status: 404 } : fallback(path, options),
  });
  fixture.version = 12;
  fixture.state = { revision: 1, items: [
    { id: "decision", type: "Decision", title: "Restricted decision", why: "Private review detail.", status: "Confirmed", keys: ["DEMO-1"], workScope: "linked", reviewed: 11, page: "55" },
  ] };
  const { origin, session } = await openApp(t, fixture);
  const product = session("refused-review");
  await product("open", origin + "/?issue=DEMO-2");
  await product("wait", "--text", "Restricted decision");
  const action = warningAction(await product("snapshot"), "Restricted decision");
  assert.ok(action);
  await product("click", action.ref);
  const review = await waitForReview(product, "Restricted decision");
  const confirm = acknowledgment(review, fixture.version);
  assert.ok(confirm);
  fixture.state = { revision: 2, items: [
    { ...fixture.state.items[0], title: "Newer decision", keys: [], workScope: "unlinked" },
  ] };
  const newer = structuredClone(fixture.state);
  denied = true;
  await product("click", confirm);
  await product("wait", "[role=alert]");
  const refused = await product("snapshot");
  assert.doesNotMatch(refused, /Restricted decision|Private review detail|Newer decision|Example/iu);
  assert.match(refused, /button "Retry"/u);
  assert.deepEqual(fixture.state, newer);
});

for (const phase of ["current validation", "proposed validation"] as const) {
  test("a lost retained Jira link refuses during " + phase, { timeout: 90000 }, async t => {
    let denied = false, reads = 0;
    const fixture = createForgeFixture({ requestJira: (path, options, fallback) => {
      if (denied && path.includes("/issue/DEMO-1")) {
        reads++;
        if (phase === "current validation" || reads > 1) return { ok: false, status: 404 };
      }
      return fallback(path, options);
    } });
    const item = { type: "Decision", title: "Visible commitment", why: "Shown before the edit.", status: "Confirmed", keys: "DEMO-1" };
    assert.equal((await fixture.call({ action: "save", item, revision: 0 })).saved, true);
    const initial = structuredClone(fixture.state);
    const { origin, session } = await openApp(t, fixture);
    const product = session("product");
    await product("open", origin + "/");
    await product("wait", "--text", "Visible commitment");
    await product("find", "role", "button", "click", "--name", "Edit", "--exact");
    await product("find", "label", "Jira keys or IDs, comma separated", "fill", "DEMO-999, DEMO-1");
    denied = true;
    await product("find", "role", "button", "click", "--name", "Save context", "--exact");
    await product("wait", "[role=alert]");
    const refused = await product("snapshot");
    assert.doesNotMatch(refused, /Visible commitment|Shown before the edit|DEMO-1|DEMO-999/iu);
    assert.match(refused, /button "Retry"/u);
    assert.deepEqual(fixture.state, initial);
    denied = false;
    await product("find", "role", "button", "click", "--name", "Retry");
    await product("wait", "--text", item.title);
    assert.deepEqual(fixture.state, initial);
  });
}
