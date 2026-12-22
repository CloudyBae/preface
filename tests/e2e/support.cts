const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { execFile }: typeof import("node:child_process") = require("node:child_process");
const { once }: typeof import("node:events") = require("node:events");
const { mkdtempDisposableSync }: typeof import("node:fs") = require("node:fs");
const { readFile, readdir }: typeof import("node:fs/promises") = require("node:fs/promises");
const { createServer }: typeof import("node:http") = require("node:http");
const { tmpdir }: typeof import("node:os") = require("node:os");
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
      const ticket = /^\/(engineer|product)\/([^/]+)$/.exec(url.pathname);
      if (request.method === "POST" && (url.pathname === "/product" || url.pathname === "/workspace" || ticket)) {
        const body = [];
        for await (const chunk of request) body.push(chunk);
        const engineer = ticket?.[1] === "engineer" || url.pathname === "/workspace";
        const issue = ticket ? { id: decodeURIComponent(ticket[2]) } : undefined;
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

async function waitForSnapshot(
  browser: (...args: string[]) => Promise<string>,
  ready: (snapshot: string) => boolean,
  message: string,
  deadline = Date.now() + 10000,
): Promise<string> {
  const snapshot = await browser("snapshot");
  if (ready(snapshot)) return snapshot;
  assert.ok(Date.now() < deadline, message);
  return waitForSnapshot(browser, ready, message, deadline);
}

function sections(snapshot: string, role: "article" | "region") {
  const lines = snapshot.split("\n");
  return lines.flatMap((line, index) => {
    const card = line.match(/- (article|region)(?: "([^"]*)")?.*?\bref=(e\d+)/);
    if (!card || card[1] !== role) return [];
    const indent = line.search(/\S/);
    const children = lines.slice(index + 1);
    const end = children.findIndex(child => child.search(/\S/) <= indent);
    const body = end < 0 ? children : children.slice(0, end);
    const actions = body.flatMap(child => {
      const match = child.match(/- (?:link|button) "([^"]+)".*?\bref=(e\d+)/);
      return match ? [{ name: match[1], ref: "@" + match[2], disabled: /\bdisabled\b/.test(child.slice(child.lastIndexOf('"') + 1)) }] : [];
    });
    return [{ name: card[2], ref: "@" + card[3], content: body.join("\n"), actions }];
  });
}

function articles(snapshot: string) {
  return sections(snapshot, "article");
}

function regionActions(snapshot: string, title: string | RegExp) {
  return sections(snapshot, "region")
    .filter(region => typeof title === "string" ? region.name === title : title.test(region.name))
    .flatMap(region => region.actions);
}

function warningAction(snapshot: string, title: string) {
  return regionActions(snapshot, title).find(action => !action.disabled);
}

function waitForReview(browser: (...args: string[]) => Promise<string>, title: string) {
  return waitForSnapshot(browser,
    page => page.includes(title) && regionActions(page, title).length === 0 && (page.match(/\b(?:v|version\s+|cell ")\d+\b/giu)?.length ?? 0) >= 2,
    "Expected the selected entry to open for review");
}

function assertReviewComparison(snapshot: string, reviewed: number, current: number) {
  const comparisons = [...snapshot.matchAll(/\b(reviewed|current)\b[\s:()–-]*(?:v|version\s+)(\d+)\b|\b(?:v|version\s+)(\d+)(?:\s+(?:is|was)\s+|\s*[:(–-]\s*)(?:last\s+)?(reviewed|current)\b/giu)]
    .map(match => ({ role: (match[1] ?? match[4]).toLowerCase(), version: Number(match[2] ?? match[3]) }));
  const headers = [...snapshot.matchAll(/- columnheader "([^"]+)"/giu)];
  const cells = [...snapshot.matchAll(/- cell "([^"]+)"/giu)];
  for (const [index, header] of headers.entries()) {
    const role = header[1].match(/\b(reviewed|current)\b/iu)?.[1].toLowerCase();
    const version = cells[index]?.[1].match(/^(?:v|version\s+)?(\d+)$/iu)?.[1];
    if (role && version) comparisons.push({ role, version: Number(version) });
  }
  const versionsFor = (role: string) => new Set(comparisons.filter(entry => entry.role === role).map(entry => entry.version));
  const message = `Expected review to compare version ${reviewed} with version ${current}`;
  assert.deepEqual(versionsFor("reviewed"), new Set([reviewed]), message);
  assert.deepEqual(versionsFor("current"), new Set([current]), message);
}

function acknowledgment(snapshot: string, version: number) {
  for (const line of snapshot.split("\n")) {
    const button = line.match(/- button "([^"]+)".*?\bref=(e\d+)/);
    if (!button || /\bdisabled\b/.test(line.slice(line.lastIndexOf('"') + 1))) continue;
    const versions = [...button[1].matchAll(/\b(?:version\s+|v)(\d+)\b/giu)];
    if (versions.length !== 1 || versions[0][1] !== String(version)) continue;
    const action = button[1].replace(versions[0][0], " ").replace(/[\s().,:-]+/gu, " ").trim();
    if (/^(?:acknowledge|accept|confirm|(?:mark|record|confirm) (?:as )?reviewed)$/iu.test(action)) return "@" + button[2];
  }
  return undefined;
}

async function captureNextLoad(browser: (...args: string[]) => Promise<string>) {
  await browser("eval", `{
    const original = window.fetch;
    window.fetch = async (input, init) => {
      window.fetch = original;
      const response = await original(input, init);
      window.__prefaceLoadCapture = { request: JSON.parse(init.body), response: await response.clone().json() };
      return response;
    };
  }`);
}

async function capturedLoad(browser: (...args: string[]) => Promise<string>) {
  return JSON.parse(await browser("eval", "window.__prefaceLoadCapture"));
}

function articleActions(snapshot: string, title: string) {
  const article = articles(snapshot).find(card => card.name === title);
  if (!article) throw new Error("Missing article for " + title);
  return article.actions;
}

async function jiraResults(product: (...args: string[]) => Promise<string>) {
  return JSON.parse(await product("eval", "JSON.parse(sessionStorage.getItem('jiraResults'))"));
}

async function inspectEngineerActions(browser: (...args: string[]) => Promise<string>, surface: string, everyControl = false, prior: string[][] | null = null) {
  const actions: {article?: string; name: string; destination: string}[] = [];
  const visited = new Set<string>();
  await browser("eval", `window.addEventListener('click', event => {
    const href = event.target.closest('a[href]')?.getAttribute('href');
    if (event.defaultPrevented || !href) return;
    event.preventDefault();
    document.getElementById('bridge-destination').textContent = href;
  })`);
  async function visit() {
    const screen = await browser("snapshot");
    const controls = screen.split("\n").flatMap(line => {
      const control = line.match(/- (?:button|link|DisclosureTriangle|menuitem) "([^"]*)".*?\bref=(e\d+)/);
      if (!control || line.includes("[disabled") || (prior && control[1] === "+ Add context") || (!everyControl && ["Back", "Refresh", "Retry", "Entire project", "Active sprints"].includes(control[1]))) return [];
      const name = control[1];
      const ref = "@" + control[2];
      const key = /^(?:Retry|Refresh|Active sprints|Entire project)$/iu.test(name) ? name : ref;
      return [{name, ref, key}];
    }).filter(control => !visited.has(control.key));
    const back = /^(?:go )?(?:back|return)\b/iu;
    const next = everyControl ? controls.findLast(control => !back.test(control.name)) ?? controls[0] : controls[0];
    if (!next) return;
    visited.add(next.key);
    const article = articles(screen).find(card => card.actions.some(action => action.ref === next.ref))?.name;
    await browser("eval", `(document.getElementById("bridge-destination") ??
      document.body.appendChild(Object.assign(document.createElement("output"), {id:"bridge-destination"}))).textContent = ""`);
    await browser("click", next.ref);
    assert.deepEqual(await jiraResults(browser), prior, surface + " offered native Jira creation");
    const destination = (await browser("get", "text", "#bridge-destination")).trim();
    actions.push({ article, name: next.name, destination });
    if (everyControl && !destination) await browser("wait", "--load", "networkidle");
    if (!back.test(next.name)) await visit();
  }
  await visit();
  return actions;
}

function confirmationText() {
  const root = document.querySelector("main") ?? document.body;
  const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const plain: string[] = [];
  const notice: string[] = [];
  while (nodes.nextNode()) {
    const parent = nodes.currentNode.parentElement;
    if (!parent?.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
        parent.closest('[aria-hidden="true"], [inert], script, style')) continue;
    const text = nodes.currentNode.textContent ?? "";
    notice.push(text);
    if (!parent.closest('output, [role="status"], [role="alert"]')) plain.push(text);
  }
  return { notice: notice.join(" "), plain: plain.join(" ") };
}

async function assertCreatedIssue(product: (...args: string[]) => Promise<string>, id: string, key: string) {
  const { notice, plain }: ReturnType<typeof confirmationText> = JSON.parse(await product("eval", "(" + confirmationText.toString() + ")()"));
  const snapshot = await product("snapshot");
  const result = /status "Created Jira issue"/.test(snapshot)
    ? await product("find", "role", "status", "text", "--name", "Created Jira issue", "--exact")
    : /\d/.test(plain) ? plain : notice;
  const words = result.match(/[\p{L}\p{N}_-]+(?:[./:=#][\p{L}\p{N}_-]+)*/gu) ?? [];
  const identifiers = words.filter(value => /^(?:[A-Z][A-Z0-9_]*-)?[1-9]\d*$/i.test(value));
  assert.ok(identifiers.length && identifiers.every(value => value === id || value.toUpperCase() === key),
    "Expected the visible Jira result to identify " + id + " or " + key);
  return notice;
}

const backgroundOnly = /\bstatus "Project background only"/;
export type Tools = {waitForReview: typeof waitForReview; assertReviewComparison: typeof assertReviewComparison; captureNextLoad: typeof captureNextLoad; capturedLoad: typeof capturedLoad; acknowledgment: typeof acknowledgment; regionActions: typeof regionActions; warningAction: typeof warningAction; waitForSnapshot: typeof waitForSnapshot; inspectEngineerActions: typeof inspectEngineerActions; jiraResults: typeof jiraResults; assertCreatedIssue: typeof assertCreatedIssue; articles: typeof articles; articleActions: typeof articleActions; openApp: typeof openApp; backgroundOnly: RegExp};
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
    const sockets = mkdtempDisposableSync(path.join(tmpdir(), "pf-"));
    const env = { ...process.env, AGENT_BROWSER_SOCKET_DIR: sockets.path };
    const run = async (...args: string[]) => {
      const timeout = args[0] === "open" ? 60_000 : 20_000;
      return (await execute("agent-browser", ["--session", role, ...args], { env, timeout })).stdout;
    };
    t.after(async () => {
      await run("close");
      sockets.remove();
    });
    return run;
  }
  return { session, origin };
}

module.exports = { waitForReview, assertReviewComparison, acknowledgment, captureNextLoad, capturedLoad, regionActions, warningAction, waitForSnapshot, openApp, inspectEngineerActions, backgroundOnly, articles, articleActions, assertCreatedIssue, jiraResults };
