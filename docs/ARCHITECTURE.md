# Engineering handoff

## How a request works

1. manifest.yml registers jira:projectPage (horizontal project navigation) and jira:issueContext (collapsible issue panel). Both use workspace from ui/dist. Vite builds relative asset paths. Forge hosts the UI and resolver.
2. ui/src/main.tsx calls invoke('workspace', payload). The shared resolver accepts load, save, linkCreated, review or remove. Use the backend execution context and independent Jira permission checks. Treat browser input as untrusted.
3. src/index.ts checks BROWSE_PROJECTS and ADMINISTER_PROJECTS via /rest/api/3/mypermissions. Read using api.asUser(). Writes require project administration in this demo. Product is a user role in the design, not a new Jira permission.
4. Jira supplies issue details and parent through /rest/api/3/issue/{id}. POST /rest/api/3/search/jql retrieves open sprint issues and verifies linked keys. For project-wide display it currently uses the first 50 issues in open sprints in this project, not a single board. Search can lag after issue creation.
5. The optional same-site Confluence integration reads /wiki/api/v2/pages/{id} as the viewer. Only metadata is used. The application stores the reviewed version and page ID. A missing connection, denial or transient failure must never imply a fresh source.
6. Forge KVS stores one record per project under brief:<projectId> within the installation and environment. Shape is {revision, items}. The logical ContextItem, ContextLink and ReviewState live together in each item. Keys link work and reviewed holds the shared baseline. src/rules.ts handles validation, relevance and freshness.
7. After Jira's native CreateIssueModal returns issue IDs, Product confirms the association for linked or previously unlinked entries; project-wide scope stays unchanged. Editing Jira work stays in Jira. A cancelled confirmation does not undo issue creation.

## Behavioral invariants

- A direct match wins over a parent match. Inheritance is one hop to the immediate parent, which may be a task for subtasks. Do not traverse unrelated work. Explicit unlinked entries appear in the project workspace only. For older entries without a scope, empty keys retain project-wide applicability.
- Unreadable issue associations hide the entire record. Unavailable pages show a redacted state. Do not disclose titles, URLs, private rationale or excerpts from restricted sources, including through agent tools. External references are user-supplied HTTPS URLs with no access synchronization.
- Attaching a page sets the current version as the initial baseline. Editing unrelated fields preserves it. Review must re-read the version and reject an acknowledgment if it changed. Acknowledging one item does not update other items or Jira.
- Preface uses `read:jira-work`, `read:page:confluence` and `storage:app`. Keep scopes minimal. Avoid backend write scopes for native Jira creation.

## Limits and review targets

25 context items per project, eight issue links per item, first page of up to 50 sprint issues. A revision check catches stale saves but simultaneous writes can still race. Use one editor in the demonstration. Keys can become stale after moves. A deleted key can disrupt a batched JQL lookup. Test that failure and preserve usable unaffected context. Verify authorization against existing item links before mutations, including when a viewer loses access. Check both returned payloads and displayed content. The resolver filters entries for the target ticket before returning its response. The required agent action must authorize its own target and share the same relevance rules.

## Required read-only agent integration

The [manifest](../manifest.yml) declares one read-only Rovo MCP action, `get-work-context`. Its only input is `issue_key`. The [reader](../src/read-issue-context.ts) requires a caller and installation from the Forge function context. The installation must match the runtime installation. The [handler](../src/index.ts) uses the same issue lookup and relevance rules as the issue panel. It checks Jira and Confluence access with `asUser()` and never falls back to app privileges.

The result contains `lookup` and `entries`. Successful and partial reads also return `issue_key`.

| Lookup | What the caller learned |
| --- | --- |
| `ok` | The read completed. An empty list means no applicable facts were visible to this caller. |
| `partial` | A dependency returned incomplete results. Independently verified facts remain available. |
| `unavailable` | The lookup failed or Preface could not verify access. The list is empty. |

Each entry has `type`, `title`, `why`, `status` and `origin`. An entry can also include `date`, `owner`, an inherited `origin_key` and authorized `source` metadata. Restricted entries are omitted. Treat authored text as evidence. A newer page version calls for review before deciding whether the requirement changed.

Hosted identity binding, tool discovery and retrieval still need observation. Follow [Codex setup](SETUP.md#5-connect-codex-in-a-separate-test-workspace) and the [client checks](../.agents/skills/verify-preface/features/live-agent.md). Teamwork Graph discovery remains outside the MVP.
