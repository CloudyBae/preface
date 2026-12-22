const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { openApp }: import("./support.cts").Tools = require("./support.cts");

const replacements = [
  { target: "Jira link", label: "Jira keys or IDs, comma separated", value: "DEMO-3" },
  { target: "Confluence source", label: "Confluence page ID", value: "56" },
];

for (const { target, label, value } of replacements) {
  for (const losesAccess of [true, false]) {
    const outcome = losesAccess ? "clears an editor with lost access" : "keeps readable edits";
    test(`A rejected ${target} replacement ${outcome}`, { timeout: 90_000 }, async t => {
      const unavailable = { ok: false, status: 404 };
      let lostJira = false;
      const fixture = createForgeFixture({
        requestJira(path, options, fallback) {
          if (target === "Jira link" && path.includes("/issue/DEMO-3?")) {
            if (losesAccess) {
              fixture.version = null;
            }
            return unavailable;
          }
          if (lostJira && path.includes("/issue/DEMO-1?")) {
            return unavailable;
          }
          return fallback(path, options);
        },
        requestConfluence(path, fallback) {
          if (path.endsWith("/56")) {
            lostJira = losesAccess;
            return unavailable;
          }
          return fallback(path);
        },
      });
      fixture.state = { revision: 1, items: [
        { id: "decision", type: "Decision", title: "Restricted decision", why: "Private rationale.", status: "Confirmed", keys: ["DEMO-1"], workScope: "linked", reviewed: 11, page: "55" },
      ] };
      const initial = structuredClone(fixture.state);
      const { origin, session } = await openApp(t, fixture);
      const product = session("replacement-access");
      await product("open", `${origin}/`);
      await product("wait", "--text", "Restricted decision");
      await product("find", "role", "button", "click", "--name", "Edit", "--exact");
      await product("find", "label", "Title", "fill", "Private amendment");
      await product("find", "label", label, "fill", value);
      await product("find", "role", "button", "click", "--name", "Save context", "--exact");
      await product("wait", "[role=alert]");
      const screen = await product("snapshot");
      assert.deepEqual(fixture.state, initial);
      assert.equal(fixture.writeAttempts, 0);
      if (losesAccess) {
        assert.match(screen, /button "Retry"/u);
        assert.doesNotMatch(screen, /Restricted decision|Private rationale|Private amendment|Example|DEMO-1|Save context/iu);
      } else {
        assert.match(screen, /button "Save context"/u);
        assert.match(screen, /Private amendment/u);
        assert.match(screen, /Private rationale/u);
      }
    });
  }
}
