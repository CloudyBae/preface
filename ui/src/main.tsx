import type { ChangeEvent, ReactNode } from "react";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { invoke, router } from "@forge/bridge";
import { createJiraWork } from "./create-jira-work.ts";
import { workScopeOf } from "../../src/shared/work-scope.ts";
import type { Workspace as ResolverWorkspace } from "../../src/index.ts";
import type { WorkScope } from "../../src/shared/work-scope.ts";
import "./style.css";

const blank = {
  type: "Objective",
  title: "",
  why: "",
  date: "",
  owner: "",
  status: "Confirmed",
  keys: "",
  workScope: "unlinked",
  page: "",
  url: "",
};
type Draft = typeof blank & { id?: string; confirm?: boolean };
interface Item extends Partial<Omit<Draft, "keys" | "workScope">> {
  id: string;
  title: string;
  why: string;
  type: string;
  keys: string[];
  workScope?: WorkScope;
  origin: string;
  matches: string[];
  restricted?: boolean;
  source?: { title: string; version: number };
  freshness?: string;
  reviewed?: number;
}
type Workspace = Omit<ResolverWorkspace, "items"> & { items: Item[] };
interface Pending { id: string; issueIds: string[]; verified: boolean }
type Change =
  | { action: "save"; item: Draft; id?: string }
  | { action: "remove"; id: string }
  | { action: "linkCreated"; id: string; issueIds: string[] }
  | { action: "review"; id: string; version: number };
type Review = Item & { source: NonNullable<Item["source"]> };
const showDate = (s?: string) =>
  s &&
  new Date(s + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
function Link({ url, children }: { url: string; children: ReactNode }) {
  return (
    <button
      className="link"
      onClick={() =>
        url.startsWith("/") ? router.navigate(url) : router.open(url)
      }
    >
      {children} ↗
    </button>
  );
}
function Ticket({ k }: { k: string }) {
  return <Link url={"/browse/" + k}>{k}</Link>;
}
function Source({ x }: { x: Item }) {
  return x.page && x.source ? (
    <Link url={"/wiki/pages/viewpage.action?pageId=" + x.page}>
      {x.source.title} · v{x.source.version} · {x.freshness === "Unavailable" ? "Review unverified" : x.freshness}
    </Link>
  ) : x.url ? (
    <Link url={x.url}>External reference · {new URL(x.url).hostname}</Link>
  ) : null;
}

function App() {
  const [data, set] = useState<Workspace>(),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [draft, edit] = useState<Draft | null>(null),
    [review, inspect] = useState<Review | null>(null),
    [pending, confirmLink] = useState<Pending | null>(null),
    [creating, setCreating] = useState(false),
    [scope, choose] = useState<"all" | "sprint">("sprint");
  async function run(change?: Change) {
    wait(true);
    fail("");
    if (!change) confirmLink((open) => open && { ...open, verified: false });
    try {
      if (change && data) {
        const response = await invoke<{ saved: true } | { error: string; retryLink?: boolean }>("workspace", {
          ...change,
          revision: data.revision,
        });
        const result = "body" in response ? response.body : response;
        if ("error" in result) {
          if (change.action === "linkCreated" && result.retryLink) {
            fail(result.error);
            return;
          }
          throw new Error(result.error);
        }
        edit(null);
        inspect(null);
        confirmLink(null);
      }
      const response = await invoke<ResolverWorkspace | { error: string }>("workspace", { action: "load" });
      const result = "body" in response ? response.body : response;
      if ("error" in result) {
        set(undefined);
        throw new Error(result.error);
      }
      if (pending && !change) {
        const verified = result.items.some(
          (item) => item.id === pending.id && !("restricted" in item && item.restricted),
        );
        confirmLink(result.admin ? { ...pending, verified } : null);
      }
      set(result);
    } catch (e) {
      if (pending) confirmLink((open) => open && { ...open, verified: false });
      fail((e instanceof Error && e.message) || "Check Forge logs and site permissions.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    run();
  }, []);
  if (!data)
    return (
      <main>
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button onClick={() => run()}>Retry</button>
          </>
        ) : (
          "Loading project context…"
        )}
      </main>
    );
  const { items, current, admin, sprint, notice, project } = data;
  const active = scope === "sprint" && sprint.length > 0;
  const list = items.filter((x) =>
    current ? x.origin : !active || workScopeOf(x) === "project" || x.matches.length,
  );
  const onlyBackground = list.length > 0 && list.every((item) => workScopeOf(item) === "project");
  const changed = list.filter((x): x is Review => x.source !== undefined && x.freshness === "Review needed");
  const entireProject = !current && !active;
  const objectives = list.filter(
    (x) => x.type === "Objective" && !x.restricted && x.status === "Confirmed",
  );
  const hero = entireProject
    ? objectives.find((x) => workScopeOf(x) === "project")
    : objectives.find((x) => x.keys.length > 0) || objectives[0];
  const commitments = list
    .filter((x) => x.type === "Commitment")
    .sort((a, b) => (a.date || "z").localeCompare(b.date || "z"));
  const priorities = list.filter(
    (x) => x !== hero && !["Commitment", "Reference"].includes(x.type),
  );
  const sources = list.filter((x) => (x.url || x.page) && x.type !== "Reference");
  function create(x: Item) {
    if (creating || busy || x.keys.length >= 8) return;
    setCreating(true);
    fail("");
    const summary = x.page || x.keys.length ? "Follow up on a Preface " + x.type.toLowerCase() : x.title;
    createJiraWork(project, summary, (issueIds) => {
      setCreating(false);
      if (issueIds.length) confirmLink({ id: x.id, issueIds, verified: true });
    }).catch((error: unknown) => {
      setCreating(false);
      fail(error instanceof Error ? error.message : "Issue creation failed.");
    });
  }
  const alerts = error && <p role="alert">{error}</p>;
  const tools = (x: Item) =>
    !current &&
    admin &&
    !x.restricted && (
      <div className="row">
        <button disabled={creating || busy} onClick={() => edit({ ...blank, ...x, workScope: workScopeOf(x), keys: x.keys.join(", ") })}>
          Edit
        </button>
        <button disabled={creating || busy || x.keys.length >= 8} onClick={() => create(x)}>Create Jira issue</button>
        {x.keys.length >= 8 && <small>All eight issue links are in use.</small>}
      </div>
    );
  if (pending) {
    const entry = pending.verified && data.items.find((item) => item.id === pending.id && !item.restricted);
    const projectWide = entry && workScopeOf(entry) === "project";
    return (
      <main className="form">
        <h1>Confirm new issue link</h1>
        <p>Jira already created issue <output aria-label="Created Jira issue">{pending.issueIds.join(", ")}</output>.</p>
        {entry ? (
          <p>{projectWide ? "Verify that the new work belongs to this project. This context will stay project-wide." : `Link it to ${entry.title}?`}</p>
        ) : (
          <output>{data.associationStatus === "partial"
            ? "Some issue links could not be checked. Refresh to verify the context."
            : "Refresh to verify the context before confirming its link."}</output>
        )}
        <p>Cancel leaves the issue in Jira. If verification or saving fails, retry here.</p>
        {alerts}
        <button disabled={busy || !entry} onClick={() => run({ action: "linkCreated", id: pending.id, issueIds: pending.issueIds })}>
          {projectWide ? "Verify project" : "Confirm link"}
        </button>
        {(!entry || error) && <button disabled={busy} onClick={() => run()}>Refresh before retry</button>}
        <button disabled={busy} onClick={() => { confirmLink(null); fail(""); }}>Cancel</button>
      </main>
    );
  }
  if (draft) {
    const field = (k: keyof typeof blank, label: string, options?: string[] | null, type = "text") => {
      const props = {
        value: draft[k],
        disabled: busy,
        onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => edit({ ...draft, [k]: e.target.value }),
        required: ["title", "why"].includes(k),
      };
      return (
        <label>
          {label}
          {options ? (
            <select {...props}>
              {options.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          ) : k === "why" ? (
            <textarea {...props} />
          ) : (
            <input {...props} type={type} />
          )}
        </label>
      );
    };
    return (
      <main className="form">
        <h1>{draft.id ? "Edit context" : "Add context"}</h1>
        <p>
          Share only information that’s safe for this project. Adding a Confluence page marks its current version reviewed.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run({ action: "save", item: draft, id: draft.id });
          }}
        >
          {field("type", "Type", [
            "Objective",
            "Commitment",
            "Requirement",
            "Decision",
            "Reference",
          ])}
          {field("title", "Title")}
          {field("why", "Why it matters")}
          {field("owner", "Owner name")}
          {field("status", "Status", ["Confirmed", "Target", "Proposed"])}
          {field("date", "Relevant date", null, "date")}
          {draft.type === "Commitment" && <small>In Why it matters, explain why this date matters to the customer or beneficiary.</small>}
          <label>Applies to
            <select disabled={busy} value={draft.workScope} onChange={(event) => edit({ ...draft, workScope: event.target.value, keys: "" })}>
              <option value="unlinked">No work linked yet</option>
              <option value="project">Entire project</option>
              <option value="linked">Specific Jira work</option>
            </select>
          </label>
          <small>
            {draft.workScope === "unlinked"
              ? "Only the Entire project view includes this entry. Choose a scope here to link it to work."
              : draft.workScope === "project"
                ? "Applies to all tickets as project background. Readers need access to any linked Confluence page."
                : "Applies to the listed tickets and their immediate children. Readers need access to all listed tickets and any linked Confluence page."}
          </small>
          {draft.workScope === "linked" && <>
            {field("keys", "Jira keys or IDs, comma separated")}
            <small>Enter a ticket key such as DEMO-2 or its numeric issue ID.</small>
          </>}
          {field("page", "Confluence page ID · optional, same site")}
          <small>Find the numeric ID after /pages/ in the full Confluence page URL.</small>
          {field("url", "Or external HTTPS link", null, "url")}
          <small>Anyone who can read this entry can see the URL. The destination controls who can open it.</small>
          {alerts}
          <div className="row">
            <button className="primary" disabled={busy}>
              Save context
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                edit(null);
                fail("");
              }}
            >
              Cancel
            </button>
            {draft.id && (
              <button
                type="button"
                disabled={busy}
                onClick={() => edit({ ...draft, confirm: true })}
              >
                Remove…
              </button>
            )}
            {draft.confirm && draft.id && (
              <>
                <p>Remove “{data.items.find((item) => item.id === draft.id)?.title || draft.title}” from Preface. Its Jira issues and Confluence page will stay intact.</p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => draft.id && run({ action: "remove", id: draft.id })}
                >
                  Confirm removal
                </button>
              </>
            )}
          </div>
        </form>
      </main>
    );
  }
  const inherited = review?.keys.length ? review.matches.filter(key => !review.keys.includes(key)) : [];
  if (review)
    return (
      <main className="form">
        <h2>Review source update</h2>
        <h3>{review.title}</h3>
        <p className="notice">
          Reviewed v{review.reviewed} → current v{review.source.version}
        </p>
        <p>
          Open the page history and compare these versions. A page edit may
          leave the requirement unchanged.
        </p>
        <button
          onClick={() =>
            router.open("/wiki/pages/viewpage.action?pageId=" + review.page)
          }
        >
          Open Confluence ↗
        </button>
        <section aria-labelledby="explicit-work">
          <h3 id="explicit-work">Explicit links</h3>
          {review.keys.length
            ? review.keys.map((k) => <Ticket key={k} k={k} />)
            : workScopeOf(review) === "unlinked" ? "No work linked yet" : "Entire project"}
        </section>
        {inherited.length > 0 && (
          <section aria-labelledby="inherited-work">
            <h3 id="inherited-work">Inherited matches in this view</h3>
            {inherited.map((k) => <Ticket key={k} k={k} />)}
          </section>
        )}
        {review.keys.length > 0 && <p>Other tickets may also inherit this context.</p>}
        <p>
          Marking this context item reviewed applies to everyone. It leaves Jira
          tickets unchanged.
        </p>
        {alerts}
        {admin && (
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              run({
                action: "review",
                id: review.id,
                version: review.source.version,
              })
            }
          >
            Mark v{review.source.version} reviewed
          </button>
        )}
        <button
          onClick={() => {
            inspect(null);
            fail("");
          }}
        >
          Back
        </button>
      </main>
    );
  function card(x: Item) {
    return (
      <article key={x.id} aria-label={x.title}>
        {entireProject && x.date && (
          <time className="date" dateTime={x.date}>
            {showDate(x.date)}
            {x.type === "Commitment" && new Date(x.date + "T23:59:59.999") < new Date() && " · Past date"}
          </time>
        )}
        <small className="card-meta">
          {[!entireProject && showDate(x.date), x.type, x.status, x.origin, workScopeOf(x) === "unlinked" && "No work linked yet", x.owner]
            .filter(Boolean)
            .join(" · ")}
        </small>
        <h3>{x.title}</h3>
        <p>{x.why}</p>
        {!entireProject && <Source x={x} />}
        <div className="row references">
          {entireProject && <Source x={x} />}
          {x.keys.map((k) => <Ticket key={k} k={k} />)}
        </div>
        {tools(x)}
      </article>
    );
  }
  function section(name: string, rows: Item[]) {
    return rows.length > 0 ? (
      <section>
        <h2>{name}</h2>
        {rows.map(card)}
      </section>
    ) : null;
  }
  const objective = hero && <div className="hero">{card(hero)}</div>;
  return (
    <main className={current ? "panel" : active ? undefined : "project-view"}>
      <header>
        <h1>{current ? "Why this matters" : "Project context"}</h1>
        {!current && (
          <>
            <button aria-pressed={!active} onClick={() => choose("all")}>
              Entire project
            </button>
            <button aria-pressed={active} onClick={() => choose("sprint")}>
              Active sprints
            </button>
            {admin && (
              <button className="primary" disabled={creating || busy} onClick={() => edit(blank)}>
                + Add context
              </button>
            )}
          </>
        )}
        <button disabled={busy} onClick={() => run()}>
          Refresh
        </button>
      </header>
      {alerts}
      {notice && (active || !sprint.length) && <output aria-label="Sprint results">{notice}</output>}
      {current && onlyBackground && data.associationStatus === "complete" && (
        <output aria-label="Project background only">No ticket-specific rationale is visible for this issue.</output>
      )}
      {current && data.sourceStatus === "partial" && (
        <output>Some source pages could not be checked. Refresh to try again.</output>
      )}
      {data.associationStatus === "partial" && (
        <output>Some issue links could not be checked. Refresh to try again.</output>
      )}
      {data.hidden && data.associationStatus !== "partial" && (
        <p>
          Some records have inaccessible or unindexed issue links. Try
          refreshing later.
        </p>
      )}
      {!current && objective}
      {changed.map((x) => (
        <section key={x.id} className="notice" aria-label={x.title}>
          <strong>Source updated · Review needed · {x.title}</strong> · v{x.reviewed} → v
          {x.source.version} <button disabled={busy} onClick={() => inspect(x)}>Review</button>
        </section>
      ))}
      {current && objective}
      {entireProject && list.length > 0 && !hero && (
        <output className="objective-state">No confirmed project objective is visible.</output>
      )}
      {!list.length && data.associationStatus !== "partial" && (
        <p className="notice">
          {current
            ? admin
              ? "No linked context is visible. In Preface, open Entire project and add or edit an entry. Under Applies to, choose Specific Jira work and enter this ticket or its parent. Choose Entire project for shared background."
              : "No linked context is visible. Ask Product to check this ticket or its parent."
            : admin
              ? "Add an objective, then link a commitment to an epic or ticket."
              : "No matching context. Product can add it."}
        </p>
      )}
      <div className="columns">
        <div>
          {!current && active && (
            <section>
              <h2>Sprint work</h2>
              {sprint.map((i) => {
                const relevant = list.filter((x) => x.keys.length && x.matches.includes(i.key));
                const reasons = relevant.filter((x) => !x.restricted);
                const unavailable = relevant.some((x) => x.restricted);
                return (
                  <article key={i.key} aria-label={i.key}>
                    <Ticket k={i.key} /> <b>{i.summary}</b> · {i.status}
                    {reasons.length > 0 && <ul>{reasons.map((x) => <li key={x.id}><strong>{x.type}:</strong> {x.why}</li>)}</ul>}
                    {unavailable && <p>Relevant source unavailable. Refresh to try again.</p>}
                    {!reasons.length && !unavailable && <p>{data.associationStatus === "partial" ? "Linked rationale could not be verified. Refresh to try again." : "No linked rationale yet"}</p>}
                  </article>
                );
              })}
            </section>
          )}
          {entireProject
            ? section("Commitments", commitments)
            : section(current ? "Applies to this ticket" : "Priorities & decisions", priorities)}
        </div>
        <div>
          {entireProject
            ? section("Priorities & decisions", priorities)
            : section("Commitments", commitments)}
          {section("References", list.filter((x) => x.type === "Reference"))}
          {!current && sources.length > 0 && (
            <section>
              <h2>Supporting sources</h2>
              {sources.map((x) => (
                <article key={x.id}>
                  <b>{x.title}</b>
                  <div className="row references"><Source x={x} /></div>
                </article>
              ))}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
const root = document.getElementById("root");
if (!root) throw new Error("Missing Preface root element.");
createRoot(root).render(<App />);
