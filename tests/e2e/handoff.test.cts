const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp, articleActions, assertCreatedIssue }: import("./support.cts").Tools = require("./support.cts");

test("Product confirms the new Jira link before the engineer sees its business reason", { timeout: 90000 }, async (t) => {
  const fixture = createForgeFixture();
  fixture.version = null;
  const title = "Audit export validation";
  const why = "The customer needs two weeks to validate the export.";
  const source = "https://example.com/private-validation-details";
  const { session, origin } = await openApp(t, fixture);
  const product = session("product");
  const engineer = session("engineer");

  await product("open", origin);
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("find", "role", "button", "click", "--name", "Add context");
  await product("find", "label", "Type", "click");
  await product("select", ":focus", "Commitment");
  await product("find", "label", "Applies to", "click");
  await product("select", ":focus", "--by", "label", "No work linked yet");
  await product("find", "label", "Title", "fill", title);
  await product("find", "label", "Why it matters", "fill", why);
  await product("find", "label", "Relevant date", "fill", "2027-01-08");
  await product("find", "label", "Or external HTTPS link", "fill", source);
  await product("find", "role", "button", "click", "--name", "Save context");
  await product("wait", "--text", title);
  await product("reload");
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", title);
  const saved = await product("find", "role", "article", "text", "--name", title, "--exact");
  assert.ok(saved.includes("Commitment"));
  assert.match(saved, /Audit export validation/);
  assert.match(saved, /No work linked yet/);
  assert.match(saved, /The customer needs two weeks to validate the export\./);
  await product("find", "role", "button", "click", "--name", "Active sprints");
  await product("wait", "--text", "DEMO-2");
  const sprint = await product("snapshot");
  assert.doesNotMatch(sprint, /Audit export validation|two weeks to validate the export/);
  const ticketData = await fixture.call({}, { id: "23" }, "engineer");
  assert.deepEqual(ticketData.items, []);
  assert.doesNotMatch(JSON.stringify(ticketData), /Audit export validation|two weeks/);
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", title);
  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  await product("wait", "--text", "Confirm new issue link");
  const modalContext = JSON.parse(await product("eval", "window.__createdIssueContext"));
  assert.equal(modalContext.data.context.projectId, "12");
  await assertCreatedIssue(product, "23", "DEMO-2");
  assert.ok(modalContext.data.context.summary.includes(title));
  assert.doesNotMatch(JSON.stringify(modalContext), /private-validation-details|two weeks to validate/i);

  await engineer("open", origin + "/?engineer");
  await engineer("wait", "--text", "Refresh");
  assert.doesNotMatch(await engineer("snapshot"), /Audit export validation|two weeks|Create Jira issue/);

  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "--text", "Project context");
  await product("wait", "--load", "networkidle");
  const project = await product("snapshot");
  assert.doesNotMatch(project, /Confirm new issue link/);
  const commitment = project.split(/- article\b/).find((entry) => entry.includes(title));
  assert.ok(commitment);
  assert.match(commitment, /(?:button|link) "[^"]*\bDEMO-2\b/);
  await engineer("open", origin + "/?engineer&workspace");
  await engineer("wait", "--text", why);
  const workspace = await engineer("snapshot");
  assert.match(workspace, /Audit export validation/);
  assert.doesNotMatch(workspace, /Create Jira issue|Confirm link/);
  const sprintTask = await engineer("find", "role", "article", "text", "--name", "DEMO-2", "--exact");
  assert.ok(sprintTask.includes(why));
  const issue = articleActions(workspace, "DEMO-2").find(action => /\bDEMO-2\b/.test(action.name));
  assert.ok(issue);
  await engineer("click", issue.ref);
  const destination = (await engineer("get", "text", "#bridge-destination")).trim();
  assert.match(destination, /^\/browse\/DEMO-2$/);
  const issueKey = destination.slice("/browse/".length);
  await engineer("open", origin + "/?engineer&issue=" + issueKey);
  await engineer("wait", "--text", why);
  await engineer("reload");
  await engineer("wait", "--text", why);
  const ticket = await engineer("snapshot");
  assert.match(ticket, /Audit export validation/);
  const reference = articleActions(ticket, title).find(action => /\bexample\.com\b/i.test(action.name));
  assert.ok(reference);
  await engineer("click", reference.ref);
  assert.equal((await engineer("get", "text", "#bridge-destination")).trim(), source);
  const direct = await engineer("find", "role", "article", "text", "--name", title, "--exact");
  assert.match(direct, /\bDirect\b/);
  assert.ok(direct.includes(why));
  assert.match(direct, /\b(?:Jan(?:uary)? 0?8,? 2027|2027-01-08|0?8 Jan(?:uary)? 2027)\b/);
  assert.doesNotMatch(ticket, /Create Jira issue|Confirm link/);
  const handoff = await fixture.call({}, { id: issueKey }, "engineer");
  assert.equal(handoff.items.find((item) => item.title === title)?.url, source);
  const commitmentId = fixture.state.items.find((item) => item.title === title)?.id;
  assert.ok(commitmentId);
  const beforeAttempt = structuredClone(fixture.state);
  const forged = await fixture.call({ action: "linkCreated", id: commitmentId, issueIds: ["24"], revision: beforeAttempt.revision }, undefined, "engineer");
  assert.ok(forged.error);
  assert.deepEqual(fixture.state, beforeAttempt);
});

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
  const jiraResults = async () => JSON.parse(await product("eval", "JSON.parse(sessionStorage.getItem('jiraResults'))"));
  await product("open", origin);
  await product("wait", "--text", title);
  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  await product("wait", "--text", "Confirm new issue link");
  const modalContext = JSON.parse(await product("eval", "window.__createdIssueContext"));
  assert.equal(modalContext.data.context.projectId, "12");
  assert.match(modalContext.data.context.summary, /\b(?:commitments?|preface work|follow[ -]?up)\b/i);
  assert.doesNotMatch(JSON.stringify(modalContext), /Audit export validation|two weeks|DEMO-1/i);
  assert.deepEqual(await jiraResults(), [["23"]]);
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
  assert.doesNotMatch(partial, /button "Confirm link"(?! [^\n]*disabled)/);
  assert.deepEqual(fixture.state, before);
  failAssociations = false;
  await product("find", "role", "button", "click", "--name", "Refresh before retry");
  await product("wait", "--text", "Link it to Updated audit export validation?");
  indexing = true;
  failAssociations = true;
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "--text", "Refresh before retry");
  const delayed = await product("snapshot");
  await assertCreatedIssue(product, "23", "DEMO-2");
  assert.match(delayed, /button "Confirm link"(?! [^\n]*disabled)/);
  assert.deepEqual(fixture.state, before);
  indexing = false;
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "--text", "Project context");
  await product("wait", "--text", "Some issue links could not be checked");
  assert.doesNotMatch(await product("snapshot"), /Confirm new issue link|Updated audit export validation/);
  assert.deepEqual(await jiraResults(), [["23"]]);
  assert.deepEqual(fixture.state.items[0].keys.toSorted(), ["DEMO-1", "DEMO-2"]);
  assert.equal(fixture.state.revision, before.revision + 1);
});

async function retryAmbiguousAssociation(t: import("node:test").TestContext, failure: "before" | "after") {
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
  const jiraResults = async () => JSON.parse(await product("eval", "JSON.parse(sessionStorage.getItem('jiraResults'))"));
  await product("open", origin);
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", "Retry-safe commitment");
  const create = articleActions(await product("snapshot"), "Retry-safe commitment").find(action => action.name === "Create Jira issue");
  assert.ok(create);
  await product("eval", "sessionStorage.setItem('createdIssueId', '26')");
  await product("click", create.ref);
  await product("wait", "--text", "Confirm new issue link");
  assert.deepEqual(await jiraResults(), [["26"]]);

  await assertCreatedIssue(product, "26", "DEMO-5");
  fixture.failNextWrite = failure;
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "[role=alert]");
  await assertCreatedIssue(product, "26", "DEMO-5");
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
  if (failure === "before") {
    permissionOutage = true;
    await product("find", "role", "button", "click", "--name", "Refresh before retry");
    await product("wait", "--load", "networkidle");
    const unavailable = await product("snapshot");
    assert.doesNotMatch(unavailable, /Retry-safe commitment|button "(?:Confirm link|Verify project)"(?![^\n]*disabled)/);
    permissionOutage = false;
    await product("find", "role", "button", "click", "--name", "Retry", "--exact");
  } else if (!/button "Confirm link"(?![^\n]*disabled)/.test(await product("snapshot"))) {
    await product("find", "role", "button", "click", "--name", "Refresh before retry");
  }
  await product("wait", "--load", "networkidle");
  await assertCreatedIssue(product, "26", "DEMO-5");
  if (failure === "after") fixture.failNextWrite = "before";
  const revisionBeforeRetry = fixture.state.revision;
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "--load", "networkidle");
  const project = await product("snapshot");
  assert.equal(fixture.state.revision, revisionBeforeRetry + (failure === "before" ? 1 : 0));
  assert.doesNotMatch(project, /Confirm new issue link/);
  assert.ok(articleActions(project, "Retry-safe commitment").some(action => /\bDEMO-5\b/.test(action.name)));
  assert.deepEqual(await jiraResults(), [["26"]]);
  const separateAfterRetry = fixture.state.items.find((item) => item.id === separate.id);
  assert.deepEqual(separateAfterRetry, separateBeforeRetry);
  assert.deepEqual(fixture.state.items.find((item) => item.title === "Retry-safe commitment")?.keys.toSorted(), ["DEMO-5"]);
}

test("Product retries an association after storage commits but reports failure", { timeout: 90000 }, (t) => retryAmbiguousAssociation(t, "after"));

test("Product retries an association after storage rejects before commit", { timeout: 90000 }, (t) => retryAmbiguousAssociation(t, "before"));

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
  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "--text", "Project context");
  assert.deepEqual((await fixture.call({}, { id: "24" }, "engineer")).items.map(item => [item.title, item.origin]), [[title, "Direct"]]);
  assert.deepEqual((await fixture.call({}, { id: "23" }, "engineer")).items, []);
});

test("Product cancellation leaves an unlinked commitment intact", { timeout: 90000 }, async (t) => {
  const fixture = createForgeFixture();
  const title = "Cancel-safe commitment";
  const why = "Keep the validation window visible.";
  assert.equal((await fixture.call({ action: "save", revision: 0, item: {
    type: "Commitment", title, why, status: "Confirmed", keys: "", workScope: "unlinked",
  } })).saved, true);
  const { session, origin } = await openApp(t, fixture);
  const product = session("product");
  const jiraResults = async () => JSON.parse(await product("eval", "JSON.parse(sessionStorage.getItem('jiraResults'))"));
  await product("open", origin);
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", title);
  const saved = structuredClone(fixture.state);
  assert.equal(saved.items[0].workScope, "unlinked");
  assert.deepEqual(saved.items[0].keys, []);

  await product("eval", "sessionStorage.setItem('cancelNextIssue', 'yes')");
  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  await product("wait", "--text", "Cancel-safe commitment");
  assert.doesNotMatch(await product("snapshot"), /Confirm new issue link/);
  assert.deepEqual(await jiraResults(), [[]]);
  assert.deepEqual(fixture.state, saved);

  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  await product("wait", "--text", "Confirm new issue link");
  assert.deepEqual(await jiraResults(), [[], ["23"]]);
  await assertCreatedIssue(product, "23", "DEMO-2");
  await product("find", "role", "button", "click", "--name", "Cancel");
  await product("wait", "--text", "Project context");
  assert.doesNotMatch(await product("snapshot"), /Confirm new issue link/);
  assert.deepEqual(fixture.state, saved);
  await product("reload");
  await product("wait", "--text", "Entire project");
  await product("find", "role", "button", "click", "--name", "Entire project");
  const reloaded = await product("snapshot");
  assert.match(reloaded, /Cancel-safe commitment/);
  assert.match(reloaded, /Keep the validation window visible\./);
  assert.match(reloaded, /No work linked yet/);
  assert.deepEqual(await jiraResults(), [[], ["23"]]);
  assert.deepEqual((await fixture.call({}, { id: "23" }, "engineer")).items, []);
  assert.deepEqual(fixture.state, saved);
});
