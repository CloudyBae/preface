const { isDeepStrictEqual }: typeof import("node:util") = require("node:util");
const { test }: typeof import("node:test") = require("node:test");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { createForgeFixture }: import("./support/forge.cts").Tools = require("./support/forge.cts");

const installation = "synthetic-site";
const context = (accountId: string) => ({ principal: { accountId }, installation: { ari: { installationId: installation } } });
const engineer = context("engineer");
const product = context("product");
const otherReader = context("other-reader");
const jiraFact = {
  id: "jira-fact",
  type: "Requirement",
  title: "Jira only marker",
  why: "This Jira fact has no page dependency.",
  status: "Confirmed",
  keys: ["DEMO-2"],
};
const pageFact = {
  id: "page-fact",
  type: "Commitment",
  title: "Protected release detail",
  why: "Protected customer rationale",
  status: "Confirmed",
  keys: ["DEMO-2"],
  page: "55",
  reviewed: 10,
};
const expectedJiraFact = {
  type: "Requirement",
  title: "Jira only marker",
  why: "This Jira fact has no page dependency.",
  status: "Confirmed",
  origin: "direct",
};
const expectedPageFact = {
  type: "Commitment",
  title: "Protected release detail",
  why: "Protected customer rationale",
  status: "Confirmed",
  origin: "direct",
  source: { kind: "confluence", page_id: "55", title: "Example", reviewed_version: 10, current_version: 11, review_state: "review_needed" },
};
const allowedProject12 = { issue_key: "DEMO-2", lookup: "ok", entries: [expectedJiraFact, expectedPageFact] };
const allowedProject13 = { issue_key: "ALT-3", lookup: "ok", entries: [{ type: "Requirement", title: "Project 13 marker", why: "Independent project marker.", status: "Confirmed", origin: "direct" }] };

function assertBothFacts(result: unknown) {
  if (isDeepStrictEqual(result, allowedProject12)) return;
  assert.deepEqual(result, { ...allowedProject12, entries: allowedProject12.entries.toReversed() });
}

async function readAs(fixture: import("./support/forge.cts").ForgeFixture, key: string, caller: ReturnType<typeof context>) {
  const start = fixture.operations.length;
  const result = await fixture.action({ issue_key: key }, caller);
  const operations = fixture.operations.slice(start);
  const users = operations.filter(operation => operation.kind === "as-user");
  assert.ok(users.length);
  assert.ok(users.every(operation => operation.accountId === caller.principal.accountId && operation.asUserArgumentCount === 0));
  assert.ok(operations.every(operation => !operation.kind.startsWith("as-app")));
  return result;
}

test("caller and project permissions isolate Jira facts while page revocation removes only page facts", async () => {
  const permissions: Record<string, { browse: boolean; admin?: boolean }> = {
    "synthetic-site:engineer:12": { browse: true },
    "synthetic-site:product:12": { browse: true, admin: true },
    "synthetic-site:engineer:13": { browse: true },
    "synthetic-site:other-reader:12": { browse: false },
  };
  const pageAccess: Record<string, boolean> = {
    "synthetic-site:engineer": true,
    "synthetic-site:product": true,
  };
  const missingConsent = new Set(["synthetic-site:engineer"]);
  const sharedStorage = new Map([
    [`${installation}:brief:12`, { revision: 1, items: [jiraFact, pageFact] }],
    [`${installation}:brief:13`, { revision: 1, items: [{ id: "project-13", type: "Requirement", title: "Project 13 marker", why: "Independent project marker.", status: "Confirmed", keys: ["ALT-3"] }] }],
  ]);
  const fixture = createForgeFixture({
    installationId: installation,
    sharedStorage,
    extraIssues: [{ id: "40", key: "ALT-3", projectId: "13" }],
    permissions,
    pageAccess,
    missingConsent,
  });

  assert.deepEqual(await readAs(fixture, "DEMO-2", engineer), { lookup: "unavailable", entries: [] });
  assert.equal(fixture.operations.some(operation => operation.kind === "storage-get"), false);
  missingConsent.clear();
  const engineerGranted = await readAs(fixture, "DEMO-2", engineer);
  const productBeforeRevocation = await readAs(fixture, "DEMO-2", product);
  pageAccess["synthetic-site:engineer"] = false;
  const engineerPageRevoked = await readAs(fixture, "DEMO-2", engineer);
  const productDuringRevocation = await readAs(fixture, "DEMO-2", product);
  pageAccess["synthetic-site:engineer"] = true;
  permissions["synthetic-site:engineer:12"].browse = false;
  const engineerJiraRevoked = await readAs(fixture, "DEMO-2", engineer);
  const engineerIndependentProject = await readAs(fixture, "ALT-3", engineer);
  const productDuringJiraRevocation = await readAs(fixture, "DEMO-2", product);
  permissions["synthetic-site:engineer:12"].browse = true;
  const engineerRestored = await readAs(fixture, "DEMO-2", engineer);
  const deniedCaller = await readAs(fixture, "DEMO-2", otherReader);

  assertBothFacts(engineerGranted);
  assertBothFacts(productBeforeRevocation);
  assert.deepEqual(engineerPageRevoked, { issue_key: "DEMO-2", lookup: "ok", entries: [expectedJiraFact] });
  assertBothFacts(productDuringRevocation);
  assert.deepEqual(engineerJiraRevoked, { lookup: "unavailable", entries: [] });
  assert.deepEqual(engineerIndependentProject, allowedProject13);
  assertBothFacts(productDuringJiraRevocation);
  assertBothFacts(engineerRestored);
  assert.deepEqual(deniedCaller, { lookup: "unavailable", entries: [] });
});

test("the permissive app fake has project, issue, and page access independently", () => {
  const fixture = createForgeFixture({ requestJira: () => ({ ok: false, status: 403 }) });
  const permission = fixture.appRead("/rest/api/3/mypermissions?projectId=12&permissions=BROWSE_PROJECTS");
  const issue = fixture.appRead("/rest/api/3/issue/DEMO-2?fields=project");
  const page = fixture.appReadPage("55");

  assert.deepEqual(permission.json?.(), { permissions: { BROWSE_PROJECTS: { havePermission: true }, ADMINISTER_PROJECTS: { havePermission: true } } });
  assert.equal(issue.status, 200);
  assert.deepEqual(issue.json?.(), { key: "DEMO-2", fields: { project: { id: "12" }, parent: { key: "DEMO-1" }, summary: "Validate", status: { name: "Open" } } });
  assert.equal(page.status, 200);
  assert.deepEqual(page.json?.(), { title: "Example", version: { number: 11 } });
});

test("upstream 403 and 404 issue denials have identical raw public results", async () => {
  const fixture = createForgeFixture({ installationId: installation, requestJira(path, options, fallback) {
    if (path.includes("/issue/DEMO-2?")) return { ok: false, status: 403 };
    if (path.includes("/issue/DEMO-8?")) return { ok: false, status: 404 };
    return fallback(path, options);
  } });

  const restricted = await readAs(fixture, "DEMO-2", engineer);
  const absent = await readAs(fixture, "DEMO-8", engineer);
  const restrictedStatus = fixture.operations.find(operation => operation.path?.includes("/issue/DEMO-2?"))?.status;
  const absentStatus = fixture.operations.find(operation => operation.path?.includes("/issue/DEMO-8?"))?.status;

  assert.equal(restrictedStatus, 403);
  assert.equal(absentStatus, 404);
  assert.deepEqual(restricted, { lookup: "unavailable", entries: [] });
  assert.deepEqual(absent, restricted);
});
