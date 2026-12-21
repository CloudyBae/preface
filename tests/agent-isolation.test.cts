const { test }: typeof import("node:test") = require("node:test");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { createForgeFixture }: import("./support/forge.cts").Tools = require("./support/forge.cts");

function state(title: string, key: string) {
  return { revision: 1, items: [{ id: title, type: "Commitment", title, why: `Marker ${title}`, status: "Confirmed", keys: [key] }] };
}

function context(accountId: string, installationId: string) {
  return { principal: { accountId }, installation: { ari: { installationId } } };
}

function expected(issueKey: string, title: string) {
  return { issue_key: issueKey, lookup: "ok", entries: [{ type: "Commitment", title, why: `Marker ${title}`, status: "Confirmed", origin: "direct" }] };
}

test("the action isolates projects within an installation and installations with colliding project and issue identifiers", async () => {
  const permissions = { "synthetic-install-a:viewer-a:12": { browse: true }, "synthetic-install-a:viewer-a:13": { browse: true }, "synthetic-install-a:viewer-c:13": { browse: true }, "synthetic-install-b:viewer-a:12": { browse: true } };
  const sharedStorage = new Map([
    ["synthetic-install-a:brief:12", state("Install A project 12", "DEMO-2")],
    ["synthetic-install-a:brief:13", state("Install A project 13", "ALT-3")],
    ["synthetic-install-b:brief:12", state("Install B project 12", "DEMO-2")],
  ]);
  const first = createForgeFixture({
    installationId: "synthetic-install-a",
    sharedStorage,
    extraIssues: [{ id: "40", key: "ALT-3", projectId: "13" }],
    permissions,
  });
  const second = createForgeFixture({
    installationId: "synthetic-install-b",
    sharedStorage,
    permissions,
  });
  const project12 = await first.action({ issue_key: "DEMO-2" }, context("viewer-a", "synthetic-install-a"));
  const project13 = await first.action({ issue_key: "ALT-3" }, context("viewer-a", "synthetic-install-a"));
  const otherInstallation = await second.action({ issue_key: "DEMO-2" }, context("viewer-a", "synthetic-install-b"));
  const wrongProjectPermission = await first.action({ issue_key: "DEMO-2" }, context("viewer-c", "synthetic-install-a"));
  const viewerCProject13 = await first.action({ issue_key: "ALT-3" }, context("viewer-c", "synthetic-install-a"));
  assert.deepEqual(project12, expected("DEMO-2", "Install A project 12"));
  assert.deepEqual(project13, expected("ALT-3", "Install A project 13"));
  assert.deepEqual(otherInstallation, expected("DEMO-2", "Install B project 12"));
  assert.deepEqual(viewerCProject13, expected("ALT-3", "Install A project 13"));
  assert.deepEqual(wrongProjectPermission, { lookup: "unavailable", entries: [] });
});
