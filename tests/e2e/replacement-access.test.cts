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

for (const { target, label, value } of replacements) {
  for (const permission of ["browse", "admin", null] as const) {
    const outcome = permission ? `clears the draft after losing ${permission} access` : "preserves a readable draft";
    test(`A failed ${target} lookup while adding context ${outcome}`, { timeout: 90_000 }, async t => {
      let proposalChecked = false;
      function refuseProposal() {
        proposalChecked = true;
        if (permission) fixture[permission] = false;
        else if (target === "Jira link") throw new Error("Private lookup diagnostic");
        return { ok: false, status: 404 };
      }
      const fixture = createForgeFixture({
        requestJira(path, options, fallback) {
          return target === "Jira link" && path.includes("/issue/DEMO-3?") ? refuseProposal() : fallback(path, options);
        },
        requestConfluence(path, fallback) {
          return target === "Confluence source" && path.endsWith("/56") ? refuseProposal() : fallback(path);
        },
      });
      fixture.state = { revision: 1, items: [
        { id: "decision", type: "Decision", title: "Private stored decision", why: "Private stored rationale", status: "Confirmed", keys: [], workScope: "project", reviewed: 11, page: "55" },
      ] };
      const original = structuredClone(fixture.state);
      const { origin, session } = await openApp(t, fixture);
      const product = session("new-entry-access");
      await product("open", origin + "/");
      await product("wait", "--text", "Private stored decision");
      await product("find", "role", "button", "click", "--name", "Add context");
      await product("find", "label", "Title", "fill", "Private new decision");
      await product("find", "label", "Why it matters", "fill", "Private new rationale");
      if (target === "Jira link") {
        await product("find", "label", "Applies to", "click");
        await product("select", ":focus", "--by", "label", "Specific Jira work");
      }
      await product("find", "label", label, "fill", value);

      const requests: unknown[] = [];
      fixture.call = new Proxy(fixture.call, {
        apply(handler, receiver, args: Parameters<typeof fixture.call>) {
          requests.push(args[0]?.action);
          return Reflect.apply(handler, receiver, args);
        },
      });
      await product("find", "role", "button", "click", "--name", "Save context", "--exact");
      await product("wait", "[role=alert]");
      const screen = await product("snapshot");
      assert.equal(proposalChecked, true);
      assert.doesNotMatch(screen, /Private lookup diagnostic/u);
      assert.equal(fixture.writeAttempts, 0);
      assert.deepEqual(fixture.state, original);
      if (!permission) {
        assert.match(screen, /Private new decision/u);
        assert.match(screen, /Private new rationale/u);
        assert.match(screen, /button "Save context"/u);
        return;
      }

      const protectedDetails = /Private (?:stored|new) (?:decision|rationale)|Example|DEMO-3|Save context/iu;
      assert.doesNotMatch(screen, protectedDetails);
      assert.doesNotMatch(await product("get", "text", "body"), protectedDetails);
      assert.match(screen, /button "Retry"/u);
      fixture.browse = true;
      fixture.admin = false;
      await product("find", "role", "button", "click", "--name", "Retry", "--exact");
      await product("wait", "--text", "Private stored decision");
      assert.doesNotMatch(await product("snapshot"), /Private new (?:decision|rationale)|button "(?:\+ Add context|Edit|Save context)"/iu);
      assert.ok(requests.includes("load"));
      assert.deepEqual(requests.filter(action => action !== "load"), ["save"]);
      assert.equal(fixture.writeAttempts, 0);
      assert.deepEqual(fixture.state, original);
    });
  }
}

for (const losesAccess of [true, false]) {
  test(`A thrown Jira replacement ${losesAccess ? "clears the editor when the original issue cannot be verified" : "keeps a readable edit"}`, { timeout: 90_000 }, async t => {
    let proposalChecked = false;
    let malformedOriginal = false;
    const fixture = createForgeFixture({ requestJira(path, options, fallback) {
      if (path.includes("/issue/DEMO-3?")) {
        proposalChecked = true;
        malformedOriginal = losesAccess;
        fixture.access = !losesAccess;
        throw new Error("Private replacement diagnostic");
      }
      if (malformedOriginal && path.includes("/issue/DEMO-1?")) return {
        ok: true, status: 200, json: () => ({ key: ["DEMO-1"], fields: { project: { id: "12" } } }),
      };
      return fallback(path, options);
    } });
    fixture.state = { revision: 1, items: [
      { id: "decision", type: "Decision", title: "Private original decision", why: "Private original rationale", status: "Confirmed", keys: ["DEMO-1"], workScope: "linked", reviewed: 11, page: "55" },
    ] };
    const original = structuredClone(fixture.state);
    const { origin, session } = await openApp(t, fixture);
    const product = session("thrown-replacement-access");
    await product("open", origin + "/");
    await product("wait", "--text", "Private original decision");
    await product("find", "role", "button", "click", "--name", "Edit", "--exact");
    await product("find", "label", "Title", "fill", "Private proposed decision");
    await product("find", "label", "Jira keys or IDs, comma separated", "fill", "DEMO-3");
    await product("find", "role", "button", "click", "--name", "Save context", "--exact");
    await product("wait", "[role=alert]");
    const screen = await product("snapshot");
    assert.equal(fixture.writeAttempts, 0);
    assert.deepEqual(fixture.state, original);
    assert.equal(proposalChecked, true);
    assert.doesNotMatch(screen, /Private replacement diagnostic/u);
    if (!losesAccess) {
      assert.match(screen, /Private proposed decision/u);
      assert.match(screen, /Private original rationale/u);
      assert.match(screen, /button "Save context"/u);
      return;
    }

    const protectedDetails = /Private (?:original|proposed) (?:decision|rationale)|Example|DEMO-[13]|Save context/iu;
    assert.doesNotMatch(screen, protectedDetails);
    assert.doesNotMatch(await product("get", "text", "body"), protectedDetails);
    assert.match(screen, /button "Retry"/u);
    await product("find", "role", "button", "click", "--name", "Retry", "--exact");
    await product("wait", "--text", "Entire project");
    assert.doesNotMatch(await product("snapshot"), protectedDetails);
    assert.equal(fixture.writeAttempts, 0);
    assert.deepEqual(fixture.state, original);
  });
}
