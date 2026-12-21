# Engineering handoff

## How a request works

1. manifest.yml registers jira:projectPage (horizontal project navigation) and jira:issueContext (collapsible issue panel). Both use workspace from ui/dist. Vite builds relative asset paths. Forge hosts the UI and resolver.
2. ui/src/main.jsx calls invoke('workspace', payload). The shared resolver accepts load, save, linkCreated, review or remove. Use the backend execution context and independent Jira permission checks. Treat browser input as untrusted.
3. src/index.js checks BROWSE_PROJECTS and ADMINISTER_PROJECTS via /rest/api/3/mypermissions. Read using api.asUser(). Writes require project administration in this demo. Product is a user role in the design, not a new Jira permission.
4. Jira supplies issue details and parent through /rest/api/3/issue/{id}. POST /rest/api/3/search/jql retrieves open sprint issues and verifies linked keys. For project-wide display it currently uses the first 50 issues in open sprints in this project, not a single board. Search can lag after issue creation.
5. The optional same-site Confluence integration reads /wiki/api/v2/pages/{id} as the viewer. Only metadata is used. The application stores the reviewed version and page ID. A missing connection, denial or transient failure must never imply a fresh source.
6. Forge KVS stores one record per project under brief:<projectId> within the installation and environment. Shape is {revision, items}. The logical ContextItem, ContextLink and ReviewState live together in each item. Keys link work and reviewed holds the shared baseline. src/rules.js handles validation, relevance and freshness.
7. After Jira's native CreateIssueModal returns issue IDs, Product confirms the association for linked or previously unlinked entries; project-wide scope stays unchanged. Editing Jira work stays in Jira. A cancelled confirmation does not undo issue creation.

## Behavioral invariants

- A direct match wins over a parent match. Inheritance is one hop to the immediate parent, which may be a task for subtasks. Do not traverse unrelated work. Explicit unlinked entries appear in the project workspace only. For older entries without a scope, empty keys retain project-wide applicability.
- Unreadable issue associations hide the entire record. Unavailable pages show a redacted state. Do not disclose titles, URLs, private rationale or excerpts from restricted sources, including through agent tools. External references are user-supplied HTTPS URLs with no access synchronization.
- Attaching a page sets the current version as the initial baseline. Editing unrelated fields preserves it. Review must re-read the version and reject an acknowledgment if it changed. Acknowledging one item does not update other items or Jira.
- The starter uses read:jira-work, read:page:confluence and storage:app. Keep scopes minimal. Avoid backend write scopes for native Jira creation.

## Limits and review targets

25 context items per project, eight issue links per item, first page of up to 50 sprint issues. A revision check catches stale saves but simultaneous writes can still race. Use one editor in the demonstration. Keys can become stale after moves. A deleted key can disrupt a batched JQL lookup. Test that failure and preserve usable unaffected context. Verify authorization against existing item links before mutations, including when a viewer loses access. Check both returned payloads and displayed content. The resolver filters entries for the target ticket before returning its response. The required agent action must authorize its own target and share the same relevance rules.

## Required read-only agent integration

For P0, factor out a server-side resolveWorkContext(issueKey) that authorizes a specific target, selects only relevant context and returns source status. Share it with the ticket view. The required read-only get_work_context action exposed via rovo:mcp should use the caller's identity and project access. Do not assume it inherits the Jira iframe context. Example target response, not an installed endpoint:

```json
{
  "issue": "TITLE-102",
  "objective": "Enterprise onboarding",
  "business_rationale": "Match titles across catalogs",
  "commitments": [{"date":"2027-01-08","reason":"Seven days to validate","origin":"TITLE-100"}],
  "requirements": [{"text":"Support external identifiers","origin":"direct"}],
  "decisions": ["Preserve v1 compatibility"],
  "sources": [{"id":"12345","reviewed_version":11,"current_version":12,"review_required":true}]
}
```

Omit unavailable content. Keep uncertainty explicit. An agent should inspect permitted sources and surface material conflicts before implementing. For Teamwork Graph, first prove one supported Jira-to-page relationship through a curated or persisted query. Explain why the page was suggested. A person must confirm it. Verify current permissions and external data restrictions before sharing graph results. TWG CLI use alone does not expose custom Forge storage.
