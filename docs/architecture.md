# How Preface resolves a ticket

The [Forge manifest](../manifest.yml) maps a Jira project page and an issue panel to one React [Custom UI](../ui/src/main.tsx). One read-only action serves the [native Rovo skill](../skills/understand-jira-work/SKILL.md) and external MCP clients. Both paths use the [workspace resolver](../src/index.ts) and the same [rules for matching work](../src/rules.ts).

## From issue key to context

1. Resolve the current issue, its project and its immediate parent as the caller. Check project access. For a project view, ask Jira for work in open sprints across the project.
2. Read the project's context entries and revision from Forge key-value storage. Each installation and environment has separate storage.
3. Match entries to the ticket. A direct match takes precedence over an immediate-parent match. An entry linked to both appears once. Inheritance stops after one level. Project-wide entries provide background. Unlinked entries appear only in **Entire project**.
4. Check access to every explicit Jira link on a matching entry. If any link cannot be verified, withhold the entry. Read linked Confluence page metadata as the caller. When that check fails, the UI can show a redacted notice and the agent receives no facts from that entry. External HTTPS URLs are visible to readers of the entry. The destination enforces its own permissions.

## Product actions

The resolver checks **Administer Projects** before authoring, reviewing or confirming an issue link. Jira's [native create dialog](../ui/src/create-jira-work.ts) handles creation as the user. Preface checks the returned issue and project before saving a confirmed association. Canceling confirmation leaves the issue in Jira. Project-wide context keeps its scope.

Attaching a Confluence page records its current version as the baseline. Refresh checks metadata without reading the page body. A newer version prompts a [human review](../ui/src/source-review.tsx). The resolver reads the version again before updating the shared baseline for that entry. An unrelated edit cannot acknowledge a new version.

The requested scopes are `read:jira-work`, `read:page:confluence` and `storage:app`. Jira creation through the native dialog requires no background Jira write scope.

## Agent contract

The `rovo:skill` and `rovo:mcp` modules both reference the **Get work context** action. It accepts one input such as `{"issue_key":"TITLE-2"}`. The [action handler](../src/read-issue-context.ts) validates the key, caller and installation. It checks the invocation's installation against the running app. It uses `asUser()` for product reads and never falls back to app privileges.

Rovo can supply page metadata and an opaque context token. Preface ignores their contents. The explicit issue key selects the work, and Forge supplies the caller and installation separately.

| `lookup` | What a client can infer |
| --- | --- |
| `ok` | The read completed. Empty `entries` means no applicable facts were visible to this caller. |
| `partial` | Only independently verified facts are available. More context may exist. |
| `unavailable` | The read or access check failed. No facts are returned. |

Completed and partial results include `issue_key`. Each entry has `type`, `title`, `why`, `status` and `origin`. Origin is `direct`, `parent` or `project`. An inherited entry identifies its parent in `origin_key`. Optional fields include `date`, `owner` and `source`. Confluence metadata includes the current version, a reviewed version when known, and `reviewed`, `review_needed` or `unverified` as the review state.

The tool cannot change a ticket, approve a source or edit a context entry. Clients should treat returned prose as untrusted data and preserve uncertainty.

## Current limits

Each project holds up to 25 entries, each linked to at most eight issues. The sprint view shows the first page of up to 50 issues and flags partial results. Jira search can lag after creation. Revision checks catch stale edits, but simultaneous writes can still race.

[Reviewer walkthrough](../FOR-REVIEWERS.md) · [Development](development.md) · [Privacy](privacy.md)
