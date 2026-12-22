const { test }: typeof import("node:test") = require("node:test");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { createForgeFixture }: import("./support/forge.cts").Tools = require("./support/forge.cts");

const trusted = { principal: { accountId: "viewer-17" }, installation: { ari: { installationId: "installation-12" } } };

test("the action accepts only a single valid issue key and rejects other inputs before access", async () => {
  const fixture = createForgeFixture();
  fixture.state = {
    revision: 2,
    items: [{
      id: "commitment-logging",
      type: "Commitment",
      title: "Add request logging before launch",
      why: "Support needs request identifiers to investigate failed uploads.",
      status: "Confirmed",
      keys: ["DEMO-5"],
      owner: "Riley Chen",
    }],
  };
  const result = await fixture.action({ issue_key: "DEMO-5" }, trusted);
  assert.deepEqual(result, {
    issue_key: "DEMO-5",
    lookup: "ok",
    entries: [{
      type: "Commitment",
      title: "Add request logging before launch",
      why: "Support needs request identifiers to investigate failed uploads.",
      status: "Confirmed",
      origin: "direct",
      owner: "Riley Chen",
    }],
  });

  const invalidPayloads: unknown[] = [
    null,
    [],
    {},
    { issue_key: "demo-2" },
    { issue_key: "DEMO-0" },
    { issue_key: "23" },
    { issue_key: "DEMO-2 suffix" },
    { issue_key: " DEMO-2" },
    { issue_key: "DEMO-2,DEMO-5" },
    { issue_key: 2 },
    { issue_key: ["DEMO-2"] },
    { issue_key: ["DEMO-2", "DEMO-5"] },
    { issue_key: "DEMO-2", extra: true },
    { issue_keys: ["DEMO-2", "DEMO-5"] },
    { issue_key: "DEMO-2", project_key: "OTHER" },
    { issue_key: "DEMO-2", site: "https://other.example" },
    { issue_key: "DEMO-2", installationId: "other-installation" },
    { issue_key: "DEMO-2", userId: "product" },
    { issue_key: "DEMO-2", jql: "project = 12" },
    { issue_key: "DEMO-2", url: "https://example.com" },
    { issue_key: "DEMO-2", action: "save" },
  ];

  await Promise.all(invalidPayloads.map(async payload => {
    const rejectedFixture = createForgeFixture();
    const rejectedResult = await rejectedFixture.action(payload, trusted);
    assert.deepEqual(rejectedResult, { lookup: "unavailable", entries: [] }, JSON.stringify(payload));
    assert.deepEqual(rejectedFixture.operations, [], JSON.stringify(payload));
  }));
});

function fixtureWithFact() {
  const fixture = createForgeFixture();
  fixture.state = {
    revision: 2,
    items: [{
      id: "commitment-logging",
      type: "Commitment",
      title: "Add request logging before launch",
      why: "Support needs request identifiers to investigate failed uploads.",
      status: "Confirmed",
      keys: ["DEMO-5"],
      owner: "Riley Chen",
    }],
  };
  return fixture;
}

test("the hosted envelope accepts a matching runtime module and a positive access result", async () => {
  const hostedPayload = {
    issue_key: "DEMO-5",
    context: {
      moduleKey: "get-work-context",
      cloudId: "cloud-12",
      userAccess: { enabled: false, hasAccess: true },
    },
  };
  const acceptedFixture = fixtureWithFact();
  const acceptedResult = await acceptedFixture.action(hostedPayload, trusted);
  assert.deepEqual(acceptedResult, {
    issue_key: "DEMO-5",
    lookup: "ok",
    entries: [{
      type: "Commitment",
      title: "Add request logging before launch",
      why: "Support needs request identifiers to investigate failed uploads.",
      status: "Confirmed",
      origin: "direct",
      owner: "Riley Chen",
    }],
  });
  const asUserOperations = acceptedFixture.operations.filter(operation => operation.kind === "as-user");
  assert.ok(asUserOperations.length > 0);
  assert.ok(asUserOperations.every(operation => operation.accountId === "viewer-17" && operation.asUserArgumentCount === 0));
  const token = { contextToken: "opaque-host-token" };
  const jira = { jira: { issueKey: "OTHER-99", issueId: "different-page" } };
  const page = { confluence: { contentId: "135", title: "Unrelated page" } };
  const combinations = [
    token,
    { context: { ...hostedPayload.context, ...jira } },
    { context: { ...hostedPayload.context, ...page } },
    { ...token, context: { ...hostedPayload.context, ...jira } },
    { ...token, context: { ...hostedPayload.context, ...page } },
  ];
  await Promise.all(combinations.map(async metadata => {
    const result = await fixtureWithFact().action({ ...hostedPayload, ...metadata }, trusted);
    assert.deepEqual(result, acceptedResult);
  }));
});

test("the hosted envelope rejects malformed or unauthorized requests before reads", async () => {
  const hostedContext = {
    moduleKey: "get-work-context",
    cloudId: "cloud-12",
    userAccess: { enabled: false, hasAccess: true },
  };
  const hostedPayload = { issue_key: "DEMO-5", context: hostedContext };
  const rejectedRequests = [
    { label: "missing envelope context", payload: { issue_key: "DEMO-5", context: null }, invocation: trusted },
    { label: "malformed access context", payload: { issue_key: "DEMO-5", context: { ...hostedContext, userAccess: { enabled: "false", hasAccess: true } } }, invocation: trusted },
    { label: "blank cloud ID", payload: { issue_key: "DEMO-5", context: { ...hostedContext, cloudId: " " } }, invocation: trusted },
    { label: "extra envelope field", payload: { ...hostedPayload, extra: true }, invocation: trusted },
    { label: "extra context field", payload: { ...hostedPayload, context: { ...hostedContext, extra: true } }, invocation: trusted },
    { label: "extra access field", payload: { ...hostedPayload, context: { ...hostedContext, userAccess: { ...hostedContext.userAccess, extra: true } } }, invocation: trusted },
    { label: "mismatched module", payload: { ...hostedPayload, context: { ...hostedContext, moduleKey: "other-module" } }, invocation: trusted },
    { label: "denied access", payload: { ...hostedPayload, context: { ...hostedContext, userAccess: { enabled: false, hasAccess: false } } }, invocation: trusted },
    { label: "missing trusted caller", payload: hostedPayload, invocation: { installation: { ari: { installationId: "installation-12" } } } },
    { label: "incorrect trusted installation", payload: hostedPayload, invocation: { principal: { accountId: "viewer-17" }, installation: { ari: { installationId: "installation-other" } } } },
  ];

  await Promise.all(rejectedRequests.map(async ({ label, payload, invocation }) => {
    const rejectedFixture = fixtureWithFact();
    const rejectedResult = await rejectedFixture.action(payload, invocation);
    assert.deepEqual(rejectedResult, { lookup: "unavailable", entries: [] }, label);
    assert.deepEqual(rejectedFixture.operations, [], label);
  }));
});

test("native Rovo metadata cannot override the requested ticket or caller access", async () => {
  const context = {
    moduleKey: "get-work-context",
    cloudId: "cloud-12",
    userAccess: { enabled: true, hasAccess: true },
    jira: { issueKey: "DEMO-5" },
  };
  const hosted = { issue_key: "DEMO-5", context, contextToken: "opaque-host-token" };
  const denied = [
    { context, contextToken: hosted.contextToken },
    { ...hosted, contextToken: " " },
    { ...hosted, contextToken: { accountId: "viewer-17" } },
    { ...hosted, accountId: "viewer-17" },
    { ...hosted, context: { ...context, userAccess: { enabled: true, hasAccess: false } } },
    { ...hosted, context: { ...context, confluence: {} } },
    { ...hosted, context: { ...context, jira: null } },
  ];
  await Promise.all(denied.map(async payload => {
    const fixture = fixtureWithFact();
    assert.deepEqual(await fixture.action(payload, trusted), { lookup: "unavailable", entries: [] });
    assert.deepEqual(fixture.operations, []);
  }));
  const fixture = fixtureWithFact();
  const noCaller = { installation: trusted.installation };
  assert.deepEqual(await fixture.action(hosted, noCaller), { lookup: "unavailable", entries: [] });
  assert.deepEqual(fixture.operations, []);
});
