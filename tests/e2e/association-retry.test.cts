const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp, waitForSnapshot, articles, articleActions, assertCreatedIssue, jiraResults }: import("./support.cts").Tools = require("./support.cts");

const confirmAction = /button "(?:Confirm link|Verify project)"(?![^\n]*disabled)/;

test("Product can recover a pending issue link without exposing a stale title", { timeout: 90000 }, async (t) => {
  let failAssociations = false;
  let indexing = false;
  const fixture = createForgeFixture({ requestJira: (path, options, fallback) => {
    if (indexing && path.includes("/issue/23?")) return { ok: false, status: 404 };
    if (failAssociations && path.includes("/search/jql") && !JSON.parse(options.body).jql.includes("openSprints")) return { ok: false, status: 503 };
    return fallback(path, options);
  } });
  const title = "Audit export validation";
  assert.equal((await fixture.call({
    action: "save", revision: 0,
    item: { type: "Commitment", title, why: "Allow two weeks for validation.", status: "Confirmed", keys: "DEMO-1" },
  })).saved, true);
  const { session, origin } = await openApp(t, fixture);
  const product = session("product");
  await product("open", origin);
  await product("wait", "--text", title);
  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  await product("wait", "--text", "Confirm new issue link");
  const modalContext = JSON.parse(await product("eval", "window.__createdIssueContext"));
  assert.equal(modalContext.data.context.projectId, "12");
  assert.match(modalContext.data.context.summary, /\b(?:commitments?|preface work|follow[ -]?up)\b/i);
  assert.doesNotMatch(JSON.stringify(modalContext), /Audit export validation|two weeks|DEMO-1/i);
  assert.deepEqual(await jiraResults(product), [["23"]]);
  const saved = fixture.state.items[0];
  assert.equal((await fixture.call({ action: "save", id: saved.id, revision: fixture.state.revision, item: {
    type: "Commitment", title: "Updated audit export validation", why: "Allow three weeks for validation.", status: "Confirmed", keys: "DEMO-1",
  } })).saved, true);
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "--text", "Another change was saved");
  const before = structuredClone(fixture.state);
  failAssociations = true;
  await product("find", "role", "button", "click", "--name", "Refresh before retry");
  await product("wait", "--text", "Some issue links could not be checked");
  const partial = await product("snapshot");
  await assertCreatedIssue(product, "23", "DEMO-2");
  assert.doesNotMatch(partial, /audit export validation|Allow two weeks|Allow three weeks|Create Jira issue/i);
  assert.doesNotMatch(partial, confirmAction);
  assert.deepEqual(fixture.state, before);
  failAssociations = false;
  await product("find", "role", "button", "click", "--name", "Refresh before retry");
  await product("wait", "--text", "Link it to Updated audit export validation?");
  indexing = true;
  failAssociations = true;
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "[role=alert]");
  t.diagnostic("Indexing delay: " + await assertCreatedIssue(product, "23", "DEMO-2"));
  assert.deepEqual(fixture.state, before);
  assert.match(await product("snapshot"), confirmAction);
  const writesBeforeRetry = fixture.writeAttempts;
  indexing = false;
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "--text", "Project context");
  await product("wait", "--text", "Some issue links could not be checked");
  assert.doesNotMatch(await product("snapshot"), /Confirm new issue link|Updated audit export validation/);
  assert.deepEqual(await jiraResults(product), [["23"]]);
  assert.deepEqual(fixture.state.items[0].keys.toSorted(), ["DEMO-1", "DEMO-2"]);
  assert.equal(fixture.state.revision, before.revision + 1);
  assert.equal(fixture.writeAttempts - writesBeforeRetry, 1);
});

async function retryAmbiguousAssociation(
  t: import("node:test").TestContext,
  failure: "before" | "after",
  refreshDuringOutage = false,
) {
  let permissionOutage = false;
  const fixture = createForgeFixture({ requestJira: (path, options, fallback) =>
    permissionOutage && path.includes("/mypermissions") ? { ok: false, status: 503 } : fallback(path, options),
  });
  assert.equal((await fixture.call({ action: "save", revision: 0, item: {
    type: "Commitment", title: "Retry-safe commitment", why: "Keep the handoff clear.", status: "Confirmed", keys: "", workScope: "unlinked",
  } })).saved, true);
  assert.equal((await fixture.call({ action: "save", revision: 1, item: {
    type: "Commitment", title: "Separate commitment", why: "Preserve this edit.", status: "Confirmed", keys: "DEMO-3",
  } })).saved, true);
  const separate = fixture.state.items.find((item) => item.title === "Separate commitment");
  assert.ok(separate);
  const { session, origin } = await openApp(t, fixture);
  const product = session("product");
  await product("open", origin);
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", "Retry-safe commitment");
  const create = articleActions(await product("snapshot"), "Retry-safe commitment").find(action => action.name === "Create Jira issue");
  assert.ok(create);
  await product("eval", "sessionStorage.setItem('createdIssueId', '26')");
  await product("click", create.ref);
  await product("wait", "--text", "Confirm new issue link");
  assert.deepEqual(await jiraResults(product), [["26"]]);

  await assertCreatedIssue(product, "26", "DEMO-5");
  fixture.failNextWrite = failure;
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "[role=alert]");
  t.diagnostic("Save failure: " + await assertCreatedIssue(product, "26", "DEMO-5"));
  if (!refreshDuringOutage) assert.match(await product("snapshot"), confirmAction);
  assert.equal(fixture.state.revision, failure === "after" ? 3 : 2);
  const linkedAfterFailure = fixture.state.items.find((item) => item.title === "Retry-safe commitment");
  assert.ok(linkedAfterFailure);
  assert.deepEqual(linkedAfterFailure.keys.toSorted(), failure === "after" ? ["DEMO-5"] : []);

  if (failure === "after") {
    const edit = await fixture.call({ action: "save", id: separate.id, revision: fixture.state.revision, item: {
      type: "Commitment", title: "Edited while retry was pending", why: "Keep this later edit.", status: "Confirmed", keys: "DEMO-3",
    } });
    assert.equal(edit.saved, true);
  }
  const separateBeforeRetry = structuredClone(fixture.state.items.find((item) => item.id === separate.id));
  assert.ok(separateBeforeRetry);
  assert.equal(separateBeforeRetry.why, failure === "after" ? "Keep this later edit." : "Preserve this edit.");
  const writesBeforeRetry = fixture.writeAttempts;
  if (refreshDuringOutage) {
    permissionOutage = true;
    await product("find", "role", "button", "click", "--name", "Refresh before retry");
    await product("wait", "[role=alert]");
    const unavailable = await product("snapshot");
    assert.doesNotMatch(unavailable, /Retry-safe commitment/);
    assert.doesNotMatch(unavailable, confirmAction);
    permissionOutage = false;
    await product("find", "role", "button", "click", "--name", "Retry", "--exact");
  }
  await product("wait", "--text", "Retry-safe commitment");
  assert.match(await product("snapshot"), confirmAction);
  await assertCreatedIssue(product, "26", "DEMO-5");
  const revisionBeforeRetry = fixture.state.revision;
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await waitForSnapshot(product, page => !/Confirm new issue link/.test(page) &&
    articles(page).some(card => card.name === "Retry-safe commitment" &&
      card.actions.some(action => /\bDEMO-5\b/.test(action.name))),
  "The saved commitment must offer its Jira issue after confirmation closes");
  assert.equal(fixture.state.revision, revisionBeforeRetry + (failure === "before" ? 1 : 0));
  assert.equal(fixture.writeAttempts - writesBeforeRetry, failure === "before" ? 1 : 0);
  assert.deepEqual(await jiraResults(product), [["26"]]);
  const separateAfterRetry = fixture.state.items.find((item) => item.id === separate.id);
  assert.deepEqual(separateAfterRetry, separateBeforeRetry);
  assert.deepEqual(fixture.state.items.find((item) => item.title === "Retry-safe commitment")?.keys.toSorted(), ["DEMO-5"]);
}

test("Product retries an association directly after storage commits but reports failure", { timeout: 90000 }, (t) => retryAmbiguousAssociation(t, "after"));

test("Product retries an association directly after storage rejects before commit", { timeout: 90000 }, (t) => retryAmbiguousAssociation(t, "before"));

test("Product recovers the pending association after a permissions outage during refresh", { timeout: 90000 },
  (t) => retryAmbiguousAssociation(t, "before", true));

test("Product uses a neutral summary for page-backed work", { timeout: 90000 }, async (t) => {
  const fixture = createForgeFixture({ projectId: "42" });
  fixture.version = 87461;
  const title = "Restricted renewal rationale";
  await fixture.call({ action: "save", revision: 0, item: {
    type: "Commitment", title, why: "A private customer exception applies.", status: "Confirmed", page: "55", keys: "", workScope: "unlinked",
  } });
  const { session, origin } = await openApp(t, fixture);
  const product = session("product");
  await product("open", origin);
  await product("eval", "sessionStorage.setItem('createdIssueId', '24')");
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", title);
  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  await product("wait", "--text", "Confirm new issue link");
  const modalContext = JSON.parse(await product("eval", "window.__createdIssueContext"));
  assert.equal(modalContext.data.context.projectId, "42");
  await assertCreatedIssue(product, "24", "DEMO-3");
  assert.match(modalContext.data.context.summary, /\b(?:commitments?|preface work|follow[ -]?up)\b/i);
  assert.doesNotMatch(JSON.stringify(modalContext), /Restricted renewal rationale|private customer exception|\bExample\b|\b55\b|87461/i);
  assert.deepEqual((await fixture.call({}, { id: "24" }, "engineer")).items, []);
  const before = structuredClone(fixture.state);
  fixture.failNextWrite = "before";
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "[role=alert]");
  t.diagnostic("Page-backed save failure: " + await assertCreatedIssue(product, "24", "DEMO-3"));
  fixture.sourceFailure = "server";
  await product("find", "role", "button", "click", "--name", "Refresh before retry");
  const unavailable = await waitForSnapshot(product,
    page => /button "\s*Refresh before retry\s*"(?![^\n]*disabled)/.test(page),
    "Product can retry once the source check finishes");
  await assertCreatedIssue(product, "24", "DEMO-3");
  assert.doesNotMatch(unavailable, /Restricted renewal rationale|private customer exception|\bExample\b|87461|Create Jira issue/i);
  assert.doesNotMatch(unavailable, confirmAction);
  assert.deepEqual(fixture.state, before);
  fixture.sourceFailure = "none";
  await product("find", "role", "button", "click", "--name", "Refresh before retry");
  await product("wait", "--text", title);
  await assertCreatedIssue(product, "24", "DEMO-3");
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "--text", "Project context");
  assert.deepEqual(await jiraResults(product), [["24"]]);
  assert.deepEqual((await fixture.call({}, { id: "24" }, "engineer")).items.map(item => [item.title, item.origin]), [[title, "Direct"]]);
  assert.deepEqual((await fixture.call({}, { id: "23" }, "engineer")).items, []);
});

test("a failed pending-link recheck keeps retry usable and cancel exits the dialog", { timeout: 90000 }, async t => {
  const fixture = createForgeFixture();
  assert.equal((await fixture.call({ action: "save", revision: 0, item: {
    type: "Commitment", title: "Recheck commitment", why: "Keep the handoff clear.", status: "Confirmed", keys: "", workScope: "unlinked",
  } })).saved, true);
  const { session, origin } = await openApp(t, fixture);
  const product = session("product");
  await product("open", origin);
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", "Recheck commitment");
  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  await product("wait", "--text", "Confirm new issue link");
  fixture.failNextWrite = "before";
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "[role=alert]");
  const connected = fixture.call;
  fixture.call = () => { throw new Error("Connection lost while verifying the created issue"); };
  await product("find", "role", "button", "click", "--name", "Refresh before retry");
  const unavailable = await waitForSnapshot(product,
    page => /button "Retry"(?![^\n]*disabled)/.test(page) && /button "Cancel"/.test(page),
    "Created issue retry and cancel controls stay available during a failed recheck");
  await assertCreatedIssue(product, "23", "DEMO-2");
  assert.doesNotMatch(unavailable, /Recheck commitment/);
  assert.doesNotMatch(unavailable, confirmAction);
  await product("find", "role", "button", "click", "--name", "Cancel", "--exact");
  fixture.call = connected;
  await product("find", "role", "button", "click", "--name", "Retry", "--exact");
  await waitForSnapshot(product, page => articles(page).some(card => card.name === "Recheck commitment"),
    "Cancel leaves a usable retry that returns to the project");
  assert.deepEqual(await jiraResults(product), [["23"]]);
  assert.deepEqual(fixture.state.items[0].keys, []);
});
