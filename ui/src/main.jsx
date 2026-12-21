import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { invoke, router } from "@forge/bridge";
import { createJiraWork } from "./create-jira-work.ts";
import { workScopeOf } from "../../src/work-scope.mts";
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
const showDate = (s) =>
  s &&
  new Date(s + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
function Link({ url, children }) {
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
function Ticket({ k }) {
  return <Link url={"/browse/" + k}>{k}</Link>;
}
function Source({ x }) {
  return x.page ? (
    <Link url={"/wiki/pages/viewpage.action?pageId=" + x.page}>
      {x.source.title} · v{x.source.version}
    </Link>
  ) : x.url ? (
    <Link url={x.url}>{new URL(x.url).hostname}</Link>
  ) : null;
}

function App() {
  const [data, set] = useState(),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [draft, edit] = useState(),
    [review, inspect] = useState(),
    [pending, confirmLink] = useState(),
    [creating, setCreating] = useState(false),
    [scope, choose] = useState("auto");
  async function run(change) {
    wait(true);
    fail("");
    try {
      if (change) {
        const result = await invoke("workspace", {
          ...change,
          revision: data.revision,
        });
        if (result.error) throw Error(result.error);
        edit(null);
        inspect(null);
        confirmLink(null);
      }
      const result = await invoke("workspace", { action: "load" });
      if (result.error) {
        confirmLink(null);
        set(undefined);
        throw Error(result.error);
      }
      if (pending && (!result.admin || !result.items.some((item) => item.id === pending.id && !item.restricted))) confirmLink(null);
      set(result);
    } catch (e) {
      fail(e.message || "Check Forge logs and site permissions.");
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
  const { items, current, admin, sprint, notice, project, sourceStatus } = data;
  const active = scope === "auto" ? !!sprint.length : scope === "sprint";
  const list = items.filter((x) =>
    current ? x.origin : !active || workScopeOf(x) === "project" || x.matches.length,
  );
  const changed = list.filter((x) => x.freshness === "Review needed");
  const hero =
    list.find(
      (x) =>
        !x.restricted &&
        x.type === "Objective" &&
        x.status === "Confirmed" &&
        x.keys.length,
    ) ||
    list.find(
      (x) =>
        x.type === "Objective" && !x.restricted && x.status === "Confirmed",
    );
  function create(x) {
    if (creating || busy || x.keys.length >= 8) return;
    setCreating(true);
    fail("");
    createJiraWork(project, (issueIds) => {
      setCreating(false);
      if (issueIds.length) confirmLink({ id: x.id, title: x.title, issueIds, projectWide: workScopeOf(x) === "project" });
    }).catch((error) => {
      setCreating(false);
      fail(error.message);
    });
  }
  const alerts = error && <p role="alert">{error}</p>;
  const tools = (x) =>
    !current &&
    admin &&
    !x.restricted && (
      <div className="row">
        <button onClick={() => edit({ ...x, workScope: workScopeOf(x), keys: x.keys.join(", ") })}>
          Edit
        </button>
        <button disabled={creating || busy || x.keys.length >= 8} onClick={() => create(x)}>Create Jira issue</button>
        {x.keys.length >= 8 && <small>All eight issue links are in use.</small>}
      </div>
    );
  if (pending) return (
    <main className="form">
      <h1>Confirm new issue link</h1>
      <p>Jira already created issue {pending.issueIds.join(", ")}. {pending.projectWide ? "Verify that the new work belongs to this project. This context will stay project-wide." : `Link it to ${pending.title}?`}</p>
      <p>Cancel leaves the issue in Jira. If verification or saving fails, retry here.</p>
      {alerts}
      <button disabled={busy} onClick={() => run({ action: "linkCreated", id: pending.id, issueIds: pending.issueIds })}>{pending.projectWide ? "Verify project" : "Confirm link"}</button>
      {error && <button disabled={busy} onClick={() => run()}>Refresh before retry</button>}
      <button disabled={busy} onClick={() => { confirmLink(null); fail(""); }}>Cancel</button>
    </main>
  );
  if (draft) {
    const field = (k, label, options, type = "text") => {
      const props = {
        value: draft[k],
        onChange: (e) => edit({ ...draft, [k]: e.target.value }),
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
            <textarea {...props} maxLength="400" />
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
          Use project-safe information. Authorized coding agents can receive this context. External links are shared references
          only. Adding a Confluence page marks its current version reviewed.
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
          <label>Applies to
            <select value={draft.workScope} onChange={(event) => edit({ ...draft, workScope: event.target.value, keys: "" })}>
              <option value="unlinked">No work linked yet</option>
              <option value="project">Entire project</option>
              <option value="linked">Specific Jira work</option>
            </select>
          </label>
          {draft.workScope === "linked" && field("keys", "Jira keys or IDs, comma separated")}
          {field("page", "Confluence page ID · optional, same site")}
          {field("url", "Or external HTTPS link", null, "url")}
          {alerts}
          <div className="row">
            <button className="primary" disabled={busy}>
              Save context
            </button>
            <button
              type="button"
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
                onClick={() => edit({ ...draft, confirm: true })}
              >
                Remove…
              </button>
            )}
            {draft.confirm && (
              <button
                type="button"
                disabled={busy}
                onClick={() => run({ action: "remove", id: draft.id })}
              >
                Confirm removal
              </button>
            )}
          </div>
        </form>
      </main>
    );
  }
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
        <h3>Linked work</h3>
        {review.keys.length
          ? review.keys.map((k) => <Ticket key={k} k={k} />)
          : workScopeOf(review) === "unlinked" ? "No work linked yet" : "Entire project"}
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
  function card(x) {
    return (
      <article key={x.id}>
        <small>
          {[showDate(x.date), x.type, x.status, x.origin, workScopeOf(x) === "unlinked" && "No work linked yet", x.owner]
            .filter(Boolean)
            .join(" · ")}
        </small>
        <h3>{x.title}</h3>
        <p>{x.why}</p>
        <Source x={x} />
        <div className="row">
          {x.keys.map((k) => (
            <Ticket key={k} k={k} />
          ))}
        </div>
        {tools(x)}
      </article>
    );
  }
  function section(name, rows) {
    return rows.length > 0 ? (
      <section>
        <h2>{name}</h2>
        {rows.map(card)}
      </section>
    ) : null;
  }
  return (
    <main className={current ? "panel" : ""}>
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
              <button className="primary" onClick={() => edit(blank)}>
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
      {notice && <p>{notice}</p>}
      {current && sourceStatus === "partial" && (
        <p role="status">Some page sources could not be loaded. Context may be incomplete.</p>
      )}
      {data.hidden && (
        <p>
          Some records have inaccessible or unindexed issue links. Try
          refreshing later.
        </p>
      )}
      {hero && <div className="hero">{card(hero)}</div>}
      {changed.map((x) => (
        <div key={x.id} className="notice">
          <strong>Source updated · {x.title}</strong> · v{x.reviewed} → v
          {x.source.version} <button onClick={() => inspect(x)}>Review</button>
        </div>
      ))}
      {!list.length && (
        <p className="notice">
          {current
            ? "No context linked yet. Ask Product to link this ticket or its parent."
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
              {!sprint.length && <p>No visible active sprint issues.</p>}
              {sprint.map((i) => (
                <article key={i.key}>
                  <Ticket k={i.key} /> <b>{i.summary}</b> · {i.status}
                  <p>
                    {list
                      .filter(
                        (x) =>
                          x.keys.length &&
                          x.matches.includes(i.key) &&
                          !x.restricted,
                      )
                      .map((x) => x.why)
                      .join(" · ") || "No linked rationale yet"}
                  </p>
                </article>
              ))}
            </section>
          )}
          {section(
            current ? "Applies to this ticket" : "Priorities & decisions",
            list.filter(
              (x) =>
                x !== hero && !["Commitment", "Reference"].includes(x.type),
            ),
          )}
        </div>
        <div>
          {section(
            "Commitments",
            list
              .filter((x) => x.type === "Commitment")
              .sort((a, b) => (a.date || "z").localeCompare(b.date || "z")),
          )}
          {section(
            "References",
            list.filter((x) => x.type === "Reference"),
          )}
          {!current && (
            <section>
              <h2>Knowledge</h2>
              {!list.some((x) => x.url || x.page) && (
                <p>Attach a Confluence ID or external link to any item.</p>
              )}
              {list
                .filter((x) => x.url || x.page)
                .map((x) => (
                  <article key={x.id}>
                    <b>{x.title}</b>
                    <br />
                    <Source x={x} />
                  </article>
                ))}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
