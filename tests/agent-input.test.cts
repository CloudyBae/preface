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
