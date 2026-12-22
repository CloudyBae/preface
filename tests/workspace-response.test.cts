const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("./support/forge.cts").Tools = require("./support/forge.cts");
const { decodeWorkspaceResponse }: typeof import("../ui/src/workspace-response.mts") = require("../ui/src/workspace-response.mts");

const transports = [
  { name: "direct", send: (value: unknown) => value },
  { name: "wrapped", send: (value: unknown) => ({ body: value, metadata: { rateLimitProperties: { rateLimitRemaining: 10 } } }) },
];

const sample = {
  id: "legacy", type: "Decision", title: "Release decision", why: "Validate in stages.",
  keys: ["DEMO-1"], status: "Confirmed",
};

async function responses() {
  const fixture = createForgeFixture();
  fixture.state = { revision: 1, items: [structuredClone(sample)] };
  const legacy = await fixture.call();
  const saved = await fixture.call({ action: "save", revision: 1, item: {
    ...sample, title: "Release plan", keys: "DEMO-2", page: "55",
  } });
  assert.deepEqual(saved, { saved: true });
  fixture.version = 12;
  const panel = await fixture.call({}, { id: "23" }, "engineer");
  const current = await fixture.call();
  fixture.version = null;
  const restricted = await fixture.call();
  return { fixture, legacy, saved, panel, current, restricted };
}

for (const { name, send } of transports) {
  test(`A ${name} response preserves complete workspaces, legacy rows, and restricted placeholders`, async () => {
    const { legacy, panel, current, restricted } = await responses();
    assert.equal(legacy.items[0].workScope, undefined);
    assert.equal(current.items.find(row => row.title === "Release plan")?.source?.title, "Example");
    assert.equal(panel.items.find(row => row.title === "Release plan")?.freshness, "Review needed");
    assert.ok(restricted.items.some(row => row.restricted));
    for (const view of [legacy, panel, current, restricted]) {
      assert.deepEqual(decodeWorkspaceResponse(send(view), "load"), view);
    }
    const changedRestrictedText = {
      ...restricted,
      items: restricted.items.map(row => row.restricted
        ? { ...row, title: "Previously hidden title", why: "Previously hidden rationale" }
        : row),
    };
    assert.deepEqual(decodeWorkspaceResponse(send(changedRestrictedText), "load"), restricted);
  });

  test(`A ${name} response rejects malformed workspace, item and issue data`, async () => {
    const { current, panel, restricted } = await responses();
    const linked = current.items.find(row => row.title === "Release plan");
    assert.ok(linked);
    const row = restricted.items.find(item => item.restricted);
    assert.ok(row);
    const sparse: unknown[] = [];
    sparse[1] = linked;
    const underTest: unknown[] = [
      { items: [], sprint: [], notice: ["Private rationale"] },
      { ...current, current: undefined },
      { ...current, notice: ["Private rationale"] },
      { ...current, project: "DEMO-3?unsafe" },
      { ...current, revision: "2" },
      { ...current, revision: -1 },
      { ...current, admin: "false" },
      { ...current, hidden: 1 },
      { ...current, sourceStatus: undefined },
      { ...current, associationStatus: "verified" },
      { ...current, items: null },
      { ...current, sprint: { 0: current.sprint[0] } },
      { ...current, sprint: [null] },
      { ...current, sprint: [{ key: "DEMO-2", status: "Open", parent: "" }] },
      { ...current, sprint: [{ key: "DEMO-2", summary: "Plan", status: [], parent: "" }] },
      { ...current, current: { key: "DEMO-2", summary: "Plan", status: "", parent: {} } },
      { ...panel, current: { key: "DEMO-2/../../route", summary: "Plan", status: "", parent: "" } },
      { ...current, saved: true },
      { ...current, retryLink: true },
      { ...current, accessRefused: false },
      { ...current, error: "Private rationale" },
      { ...current, items: sparse },
    ];
    for (const override of [
      { id: undefined },
      { title: ["Private rationale"] },
      { why: {} },
      { type: undefined },
      { keys: ["DEMO-1/../../route"] },
      { matches: ["https://example.test"] },
      { origin: ["Private rationale"] },
      { owner: 23 },
      { workScope: "everything" },
      { restricted: "false" },
      { date: "2026-02-31" },
      { page: "55&next=private" },
      { url: "javascript:void(0)" },
      { url: "https://user:pass@example.test" },
      { source: { title: ["Private rationale"], version: 12 } },
      { source: { title: "Example", version: "12" } },
      { source: undefined },
      { freshness: undefined },
      { source: undefined, freshness: undefined },
      { reviewed: [] },
      { confirm: true },
      { freshness: "Unverified" },
      { page: "", source: { title: "Example", version: 12 } },
    ]) {
      underTest.push({ ...current, items: [{ ...linked, ...override }] });
    }
    underTest.push({ ...restricted, items: [{ ...row, url: "https://example.test" }] });
    for (const malformed of underTest) {
      assert.equal(decodeWorkspaceResponse(send(malformed), "load"), undefined, JSON.stringify(malformed));
    }
  });

  test(`A ${name} response distinguishes exact save acknowledgments and supported public errors`, async () => {
    const { fixture, saved, current } = await responses();
    const invalidSave = await fixture.call({ action: "save", revision: 2 });
    assert.ok(invalidSave.error);
    const refusal = await fixture.call({ action: "remove", id: sample.id, revision: 2 }, undefined, "engineer");
    assert.equal("accessRefused" in refusal && refusal.accessRefused, true);
    const linkError = await fixture.call({ action: "linkCreated", id: sample.id, revision: 2, issueIds: ["25"] });
    const staleLinkError = await fixture.call({ action: "linkCreated", id: sample.id, revision: 1, issueIds: ["25"] });
    assert.equal("retryLink" in linkError && linkError.retryLink, true);
    assert.equal("retryLink" in staleLinkError && staleLinkError.retryLink, false);
    assert.deepEqual(decodeWorkspaceResponse(send(saved), "linkCreated"), saved);
    assert.deepEqual(decodeWorkspaceResponse(send(invalidSave), "save"), invalidSave);
    assert.deepEqual(decodeWorkspaceResponse(send(refusal), "remove"), refusal);
    assert.deepEqual(decodeWorkspaceResponse(send(linkError), "linkCreated"), linkError);
    assert.deepEqual(decodeWorkspaceResponse(send(staleLinkError), "linkCreated"), staleLinkError);
    assert.equal(decodeWorkspaceResponse(send(saved), "load"), undefined);
    assert.equal(decodeWorkspaceResponse(send(linkError), "load"), undefined);
    assert.equal(decodeWorkspaceResponse(send(linkError), "save"), undefined);

    for (const malformed of [
      null, [], "Unexpected response", current, { saved: false }, { saved: "true" },
      { saved: true, error: "Private rationale" }, { saved: true, items: [], sprint: [] },
      { saved: true, retryLink: true }, { error: "" }, { error: "  " }, { error: ["Private rationale"] },
      { error: "Unverified", accessRefused: false }, { error: "Unverified", retryLink: "true" },
      { error: "Unverified", accessRefused: true, retryLink: true }, { error: "Unverified", items: [] },
    ]) {
      assert.equal(decodeWorkspaceResponse(send(malformed), "linkCreated"), undefined, JSON.stringify(malformed));
    }
  });
}

test("A readable source with an unverified legacy review baseline remains visible", async () => {
  const fixture = createForgeFixture();
  fixture.state = { revision: 1, items: [
    { ...sample, id: "missing-baseline", page: "55" },
    { ...sample, id: "unknown-baseline", page: "55", reviewed: 0 },
  ] };
  const view = await fixture.call();
  assert.deepEqual(view.items.map(row => row.freshness), ["Unavailable", "Unavailable"]);
  assert.deepEqual(decodeWorkspaceResponse(view, "load"), view);
});

test("A reply cannot hide a second variant in its transport wrapper", () => {
  const saved = { saved: true };
  assert.deepEqual(decodeWorkspaceResponse({ body: saved }, "linkCreated"), saved);
  for (const malformed of [
    { body: saved, saved: true }, { body: saved, error: "Unverified" },
    { body: saved, metadata: [] }, { body: { body: saved } },
  ]) {
    assert.equal(decodeWorkspaceResponse(malformed, "linkCreated"), undefined);
  }
});
