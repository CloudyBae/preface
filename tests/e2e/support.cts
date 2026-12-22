const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { execFile }: typeof import("node:child_process") = require("node:child_process");
const { once }: typeof import("node:events") = require("node:events");
const { readFile, readdir }: typeof import("node:fs/promises") = require("node:fs/promises");
const { createServer }: typeof import("node:http") = require("node:http");
const path: typeof import("node:path") = require("node:path");
const { promisify }: typeof import("node:util") = require("node:util");

const execute = promisify(execFile);
const distribution = path.resolve(__dirname, "../../ui/dist");

async function serveApp(fixture: import("../support/forge.cts").ForgeFixture) {
  const moduleTools: typeof import("node:module") = require("node:module");
  const bridge = moduleTools.stripTypeScriptTypes(await readFile(path.join(__dirname, "bridge.ts"), "utf8"));
  const index = (await readFile(path.join(distribution, "index.html"), "utf8"))
    .replace('<script type="module"', '<script src="/bridge.js"></script><script type="module"');
  const files = new Map<string, [string, string]>([
    ["/", ["text/html", index]],
    ["/bridge.js", ["text/javascript", bridge]],
  ]);
  const assetNames = await readdir(path.join(distribution, "assets"));
  await Promise.all(assetNames.map(async (name) => {
    files.set("/assets/" + name, [
      name.endsWith(".css") ? "text/css" : "text/javascript",
      await readFile(path.join(distribution, "assets", name), "utf8"),
    ]);
  }));
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? "/", "http://localhost");
      if (request.method === "POST" && (url.pathname === "/product" || url.pathname === "/workspace" || url.pathname.startsWith("/engineer/"))) {
        const body = [];
        for await (const chunk of request) body.push(chunk);
        const engineer = url.pathname.startsWith("/engineer/") || url.pathname === "/workspace";
        const issue = url.pathname.startsWith("/engineer/") ? { id: decodeURIComponent(url.pathname.slice("/engineer/".length)) } : undefined;
        const result = await fixture.call(JSON.parse(Buffer.concat(body).toString("utf8")), issue, engineer ? "engineer" : "product");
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

function articles(snapshot: string) {
  const lines = snapshot.split("\n");
  return lines.flatMap((line, index) => {
    const card = line.match(/- article(?: "([^"]*)")?.*?\bref=(e\d+)/);
    if (!card) return [];
    const indent = line.search(/\S/);
    const children = lines.slice(index + 1);
    const end = children.findIndex(child => child.search(/\S/) <= indent);
    const body = end < 0 ? children : children.slice(0, end);
    const actions = body.flatMap(child => {
      const match = child.match(/- (?:link|button) "([^"]+)".*?\bref=(e\d+)/);
      return match ? [{ name: match[1], ref: "@" + match[2] }] : [];
    });
    return [{ name: card[1], ref: "@" + card[2], content: body.join("\n"), actions }];
  });
}

function articleActions(snapshot: string, title: string) {
  const article = articles(snapshot).find(card => card.name === title);
  if (!article) throw new Error("Missing article for " + title);
  return article.actions;
}

async function jiraResults(product: (...args: string[]) => Promise<string>) {
  return JSON.parse(await product("eval", "JSON.parse(sessionStorage.getItem('jiraResults'))"));
}

function confirmationText() {
  const root = document.querySelector("main") ?? document.body;
  const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const blocks = new Map<Element, string>();
  const outputs = new Map<Element, { text: string; block: Element }>();
  while (nodes.nextNode()) {
    const parent = nodes.currentNode.parentElement;
    if (!parent?.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
        parent.closest('[aria-hidden="true"], [inert], script, style')) continue;
    const text = nodes.currentNode.textContent ?? "";
    const output = parent.closest('output, [role="status"]');
    let block: Element = parent;
    while (block !== root && getComputedStyle(block).display.startsWith("inline") && block.parentElement) {
      block = block.parentElement;
    }
    if (block === root && output && root.contains(output)) block = output;
    blocks.set(block, (blocks.get(block) ?? "") + text);
    if (output) outputs.set(output, { text: (outputs.get(output)?.text ?? "") + text, block });
  }

  const standalone = new Set([...outputs.values()].filter(({ text, block }) =>
    text.trim() === blocks.get(block)?.trim()).map(({ block }) => block));
  return {
    blocks: [...blocks].map(([element, text]) => ({
      text: text.trim().replace(/\s+/g, " "),
      announcement: standalone.has(element) || Boolean(element.closest('output, [role="status"], [role="alert"]')),
    })).filter(({ text }) => text),
    outputs: [...outputs.values()].map(({ text, block }) => ({ value: text, notice: blocks.get(block) ?? text })),
  };
}

async function assertCreatedIssue(product: (...args: string[]) => Promise<string>, id: string, key: string) {
  const { blocks, outputs }: ReturnType<typeof confirmationText> = JSON.parse(await product("eval", "(" + confirmationText.toString() + ")()"));
  const wordPattern = /[\p{L}\p{N}_-]+(?:[./:=#][\p{L}\p{N}_-]+)*/gu;
  const issuePattern = /^(?:[A-Z][A-Z0-9_]*-)?[1-9]\d*$/i;
  const issueTokens = (text: string) => (text.match(wordPattern) ?? []).filter(value => issuePattern.test(value));
  const result = outputs.find(({ value, notice }) => {
    const words = value.match(wordPattern);
    return value.trim() !== notice.trim() && words?.every(word => issuePattern.test(word));
  });
  let issues: string[];
  if (result) {
    issues = issueTokens(result.value + " " + result.notice);
  } else {
    const notices = blocks.map(({ text, announcement }) => ({ issues: issueTokens(text), announcement }))
      .filter(notice => notice.issues.length);
    const plainNotices = notices.filter(notice => !notice.announcement);
    const keyedNotice = plainNotices.find(notice => notice.issues.some(value => value.includes("-")));
    issues = keyedNotice?.issues ?? plainNotices.flatMap(notice => notice.issues);
    if (!issues.length && notices.length === 1) issues = notices[0].issues;
  }
  assert.ok(issues.length && issues.every(value => value === id || value.toUpperCase() === key),
    "Expected an unambiguous visible Jira issue " + id + " or " + key);
  return blocks.map(({ text }) => text).join(" ");
}

const backgroundOnly = /\bstatus "Project background only"/;
export type Tools = {jiraResults: typeof jiraResults; assertCreatedIssue: typeof assertCreatedIssue; articles: typeof articles; articleActions: typeof articleActions; openApp: typeof openApp; backgroundOnly: RegExp};
async function openApp(t: import("node:test").TestContext, fixture: import("../support/forge.cts").ForgeFixture) {
  const server = await serveApp(fixture);
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected a loopback port");
  const origin = "http://127.0.0.1:" + address.port;
  t.after(() => new Promise<void>((resolve) => {
    server.close(() => resolve());
    server.closeAllConnections();
  }));
  function session(role: string) {
    const name = `preface-${role}-${process.pid}`;
    const run = async (...args: string[]) => (await execute("agent-browser", ["--session", name, ...args], { timeout: 20000 })).stdout;
    t.after(async () => { await run("close"); });
    return run;
  }
  return { session, origin };
}

module.exports = { openApp, backgroundOnly, articles, articleActions, assertCreatedIssue, jiraResults };
