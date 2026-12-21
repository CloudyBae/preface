const assert = require("node:assert/strict");
const { execFile } = require("node:child_process");
const { once } = require("node:events");
const { readFile, readdir } = require("node:fs/promises");
const { createServer } = require("node:http");
const path = require("node:path");
const { test } = require("node:test");
const { promisify } = require("node:util");
const { createForgeFixture } = require("../support/forge.cjs");

const execute = promisify(execFile);
const distribution = path.resolve(__dirname, "../../ui/dist");

async function serveApp(fixture) {
  const bridge = await readFile(path.join(__dirname, "bridge.js"));
  const index = (await readFile(path.join(distribution, "index.html"), "utf8"))
    .replace('<script type="module"', '<script src="/bridge.js"></script><script type="module"');
  const files = new Map([
    ["/", ["text/html", index]],
    ["/bridge.js", ["text/javascript", bridge]],
  ]);
  const assetNames = await readdir(path.join(distribution, "assets"));
  await Promise.all(assetNames.map(async (name) => {
    files.set("/assets/" + name, [
      name.endsWith(".css") ? "text/css" : "text/javascript",
      await readFile(path.join(distribution, "assets", name)),
    ]);
  }));
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://localhost");
      if (request.method === "POST" && ["/product", "/engineer"].includes(url.pathname)) {
        const body = [];
        for await (const chunk of request) body.push(chunk);
        const engineer = url.pathname === "/engineer";
        const result = await fixture.call(JSON.parse(Buffer.concat(body)), engineer ? { id: "23" } : undefined, engineer ? "engineer" : "product");
        response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(result));
        return;
      }
      const file = files.get(url.pathname);
      if (request.method === "GET" && file) response.writeHead(200, { "Content-Type": file[0] }).end(file[1]);
      else response.writeHead(404).end();
    } catch (error) {
      response.writeHead(500).end(String(error));
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server;
}

test("Product confirms the new Jira link before the engineer sees its business reason", { timeout: 90000 }, async (t) => {
  const fixture = createForgeFixture();
  const title = "Audit export validation";
  const why = "The customer needs two weeks to validate the export.";
  assert.equal((await fixture.call({
    action: "save", revision: 0,
    item: { type: "Commitment", title, why, status: "Confirmed", workScope: "unlinked", keys: "" },
  })).saved, true);

  const server = await serveApp(fixture);
  const origin = "http://127.0.0.1:" + server.address().port;
  t.after(() => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  function session(role) {
    const name = `preface-${role}-${process.pid}`;
    const run = async (...args) => (await execute("agent-browser", ["--session", name, ...args], { timeout: 20000 })).stdout;
    t.after(() => run("close"));
    return run;
  }
  const product = session("product");
  const engineer = session("engineer");

  await product("open", origin);
  await product("find", "role", "button", "click", "--name", "Entire project");
  await product("wait", "--text", title);
  await product("find", "role", "button", "click", "--name", "Create Jira issue");
  await product("wait", "--text", "Confirm new issue link");

  await engineer("open", origin + "/?engineer");
  await engineer("wait", "--text", "No context linked yet");
  assert.doesNotMatch(await engineer("snapshot"), /Audit export validation|two weeks|Create Jira issue/);

  await product("find", "role", "button", "click", "--name", "Confirm link");
  await product("wait", "--text", "DEMO-2");
  await engineer("reload");
  await engineer("wait", "--text", why);
  const ticket = await engineer("snapshot");
  assert.match(ticket, /Audit export validation/);
  assert.match(ticket, /Direct/);
  assert.doesNotMatch(ticket, /Create Jira issue|Confirm link/);
});
