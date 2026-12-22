const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("./support/forge.cts").Tools = require("./support/forge.cts");

const entry = {
  id: "release", title: "Private release decision", why: "Private release rationale.", type: "Decision",
  status: "Confirmed", keys: ["DEMO-1"], workScope: "linked", page: "55", reviewed: 11,
};
const confirm = { action: "linkCreated", id: entry.id, revision: 1, issueIds: ["24"] };
const focus = { id: "23" };
const accessChanges = ["none", "browse", "admin", "original issue", "panel issue", "page"] as const;

for (const failure of ["lookup", "before", "after"] as const) {
  const losses = failure === "lookup" ? accessChanges : [...accessChanges, "new link"] as const;
  for (const lost of losses) {
    test(`Confirmation failure (${failure}) checks ${lost === "none" ? "still-readable context" : "lost " + lost}`, async () => {
      let indexing = failure === "lookup", revoked = false;
      const fixture = createForgeFixture({ requestJira(path, options, fallback) {
        if (indexing && path.includes("/issue/24?")) {
          revoke();
          return { ok: false, status: 404 };
        }
        if (revoked && (
          (lost === "original issue" && path.includes("/issue/DEMO-1?")) ||
          (lost === "panel issue" && path.includes("/issue/23?")) ||
          (lost === "new link" && path.includes("/issue/DEMO-3?"))
        )) return { ok: false, status: 404 };
        return fallback(path, options);
      } });
      function revoke() {
        revoked = true;
        if (lost === "browse") fixture.browse = false;
        if (lost === "admin") fixture.admin = false;
        if (lost === "page") fixture.version = null;
      }
      fixture.state = { revision: 1, items: [structuredClone(entry)] };
      const initial = structuredClone(fixture.state);
      if (failure !== "lookup") {
        let nextWrite: typeof fixture.failNextWrite = failure;
        Object.defineProperty(fixture, "failNextWrite", {
          get: () => nextWrite,
          set: (value: typeof fixture.failNextWrite) => {
            nextWrite = value;
            if (value === undefined) revoke();
          },
        });
      }

      const refused = await fixture.call(confirm, focus);
      assert.ok(refused.error?.trim());
      assert.equal(refused.saved, undefined);
      assert.equal("retryLink" in refused && refused.retryLink === true, lost === "none");
      assert.doesNotMatch(JSON.stringify(refused), /Private release|DEMO-[13]|Example|\b55\b/iu);
      assert.equal(fixture.writeAttempts, failure === "lookup" ? 0 : 1);
      if (failure === "after") {
        assert.deepEqual(fixture.state, {
          revision: 2, items: [{ ...entry, keys: ["DEMO-1", "DEMO-3"] }],
        });
      } else {
        assert.deepEqual(fixture.state, initial);
      }

      indexing = revoked = false;
      fixture.admin = fixture.browse = true;
      fixture.version = 11;
      const attempts = fixture.writeAttempts;
      assert.equal((await fixture.call(confirm, focus)).saved, true);
      assert.equal(fixture.writeAttempts - attempts, failure === "after" ? 0 : 1);
      assert.deepEqual(fixture.state, {
        revision: 2, items: [{ ...entry, keys: ["DEMO-1", "DEMO-3"] }],
      });
    });
  }
}

test("A stale confirmation may not immediately retry an unreadable new issue", async () => {
  const fixture = createForgeFixture({ requestJira(path, options, fallback) {
    return path.includes("/issue/24?") ? { ok: false, status: 404 } : fallback(path, options);
  } });
  fixture.state = { revision: 2, items: [structuredClone(entry)] };
  const initial = structuredClone(fixture.state);
  const refused = await fixture.call(confirm);
  assert.ok(refused.error?.trim());
  assert.notEqual("retryLink" in refused && refused.retryLink, true);
  assert.equal(refused.saved, undefined);
  assert.equal(fixture.writeAttempts, 0);
  assert.deepEqual(fixture.state, initial);
});
