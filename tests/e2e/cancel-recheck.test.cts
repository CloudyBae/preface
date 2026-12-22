const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { test }: typeof import("node:test") = require("node:test");
const { createForgeFixture }: import("../support/forge.cts").Tools = require("../support/forge.cts");
const { articles, openApp }: import("./support.cts").Tools = require("./support.cts");

const cases = [
  { service: "Jira", form: "add", outcome: "withheld" },
  { service: "Jira", form: "edit", outcome: "restored" },
  { service: "Confluence", form: "add", outcome: "read failure" },
  { service: "Confluence", form: "edit", outcome: "withheld" },
] as const;

for (const { service, form, outcome } of cases) {
  test(`Cancel after a refused ${service} association in the ${form} form rechecks access (${outcome})`, { timeout: 90_000 }, async t => {
    const linked = service === "Jira";
    let proposalChecked = false;
    const fixture = createForgeFixture({
      requestJira(path, options, fallback) {
        if (linked && path.includes("/issue/DEMO-1?")) {
          proposalChecked = true;
          fixture.access = false;
          return { ok: false, status: 403 };
        }
        return fallback(path, options);
      },
      requestConfluence(path, fallback) {
        if (!linked && path.endsWith("/55")) {
          if (!fixture.version) proposalChecked = true;
          return fallback(path);
        }
        return fallback(path);
      },
    });
    const independent = {
      id: "independent", title: "Independent staffing decision", type: "Decision",
      why: "Reserve time for the support team.", status: "Confirmed", keys: [], workScope: "project",
    };
    const protectedEntry = {
      ...independent, id: "protected", title: "Private release decision", why: "Private launch sequence",
      ...(linked ? { keys: ["DEMO-1"], workScope: "linked" } : { page: "55", reviewed: 11 }),
    };
    fixture.state = { revision: 1, items: [independent, protectedEntry] };
    const initial = structuredClone(fixture.state);
    const sensitive = linked ? /Private release decision|Private launch sequence|DEMO-1/u :
      /Private release decision|Private launch sequence|Example|pageId=55/u;
    const draftTitle = "Unsaved staffing change";
    const draftReason = "Keep a second reviewer available.";

    const { origin, session } = await openApp(t, fixture);
    const product = session("cancel-recheck");
    const click = (name: string) => product("find", "role", "button", "click", "--name", name, "--exact");
    const fill = (label: string, value: string) => product("find", "label", label, "fill", value);
    await product("open", origin);
    await product("wait", "--text", protectedEntry.title);
    const prior = await product("snapshot");
    assert.match(prior, sensitive);
    if (form === "edit") {
      const edit = articles(prior).find(card => card.name === independent.title)?.actions.find(action => action.name === "Edit");
      assert.ok(edit);
      await product("click", edit.ref);
    } else {
      await click("+ Add context");
    }

    await fill("Title", draftTitle);
    await fill("Why it matters", draftReason);
    if (linked) {
      await product("find", "label", "Applies to", "click");
      await product("select", ":focus", "--by", "label", "Specific Jira work");
      await fill("Jira keys or IDs, comma separated", "DEMO-1");
    } else {
      await fill("Confluence page ID", "55");
      fixture.version = null;
    }

    const actions: unknown[] = [];
    let holdLoad = false;
    const started = Promise.withResolvers<void>();
    const release = Promise.withResolvers<void>();
    fixture.call = new Proxy(fixture.call, {
      async apply(handler, receiver, args: Parameters<typeof fixture.call>) {
        const action = args[0]?.action ?? "load";
        actions.push(action);
        if (action === "load" && holdLoad) {
          holdLoad = false;
          started.resolve();
          await release.promise;
        }
        return Reflect.apply(handler, receiver, args);
      },
    });
    await click("Save context");
    await product("wait", "[role=alert]");
    const retained = await product("snapshot");
    assert.ok(proposalChecked, "Save must reach the refused association.");
    assert.ok(retained.includes(draftTitle) && retained.includes(draftReason), retained);
    assert.match(retained, /button "Save context"/u);
    assert.deepEqual(fixture.state, initial);
    assert.equal(fixture.writeAttempts, 0);

    try {
      holdLoad = true;
      await click("Cancel");
      const missingLoad = setTimeout(() => started.reject(new Error("Cancel did not reload the workspace.")), 5_000);
      try {
        await started.promise;
      } finally {
        clearTimeout(missingLoad);
      }
      const waiting = await product("snapshot");
      assert.doesNotMatch(waiting, sensitive);
      assert.ok(!waiting.includes(draftTitle) && !waiting.includes(independent.title), waiting);
      assert.doesNotMatch(await product("get", "text", "body"), sensitive);
      if (outcome === "read failure") fixture.browse = false;
      if (outcome === "restored") fixture.access = true;
    } finally {
      release.resolve();
    }

    if (outcome === "read failure") {
      await product("wait", "[role=alert]");
      const failed = await product("snapshot");
      assert.doesNotMatch(failed, sensitive);
      assert.ok(!failed.includes(draftTitle) && !failed.includes(independent.title), failed);
      assert.match(failed, /button "Retry"/u);
      fixture.browse = true;
      await click("Retry");
    }
    await product("wait", "--text", independent.title);
    const refreshed = await product("snapshot");
    assert.ok(!refreshed.includes(draftTitle), refreshed);
    if (outcome === "restored") {
      assert.ok(articles(refreshed).some(card => card.name === protectedEntry.title), refreshed);
    } else {
      assert.doesNotMatch(refreshed, sensitive);
      assert.doesNotMatch(await product("get", "text", "body"), sensitive);
    }
    assert.deepEqual(actions.filter(action => action !== "load"), ["save"]);
    assert.equal(fixture.writeAttempts, 0);
    assert.deepEqual(fixture.state, initial);
  });
}
