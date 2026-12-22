# Preface

**Give engineers the business reason behind a ticket wherever they work, from the Jira board to Rovo and Codex.**

[Judge walkthrough](FOR-REVIEWERS.md) · [Try the Rovo skill](FOR-REVIEWERS.md#try-the-rovo-skill) · [Connect Codex](docs/development.md#connect-a-coding-agent) · [How it works](docs/architecture.md) · [Codegeist entry](docs/devpost.md)

> **Why ship the API on January 8 if the customer goes live on January 15?**
>
> Client A needs a full week to validate imports. A one-day delay takes a day away from testing.

Product records that commitment once on the onboarding epic. Engineers see it alongside the work in their active sprints, even when a child ticket only says “Add external IDs.”

![Preface in the active sprint. The API deadline and customer validation window appear next to the work, with a warning that the import requirements changed.](docs/images/sprint.png)

## From a decision to the code

| In Jira | What the team can do |
| --- | --- |
| **Project page** | Product can share objectives, commitments, requirements, decisions and references. Link existing work or create an issue in Jira and confirm the link. |
| **Issue panel** | Engineers can distinguish a requirement for this ticket from a decision inherited from its parent or a project-wide objective. |
| **Source review** | When a linked Confluence page changes, compare the reviewed and current versions. Product decides whether to revise the requirement. |

## One ticket, two ways to ask

Imagine you’re picking up **Add external IDs**. The ticket describes the change, but the deadline comes from its parent epic. The linked Confluence page has also changed since Product reviewed it. Use your own issue key in place of `TITLE-2`.

| Where you work | What to ask |
| --- | --- |
| **[Rovo with Understand Jira work](FOR-REVIEWERS.md#try-the-rovo-skill)** | “Why does TITLE-2 matter, and what should I confirm before I start?” |
| **[Codex with Atlassian MCP](FOR-REVIEWERS.md#ask-a-coding-agent)** | “Plan TITLE-2 using Preface. Which constraint should I cover with a regression test?” |

<table>
<tr>
<td width="53%" valign="top">
<img src="docs/images/source-review.gif" alt="The issue panel flags a change from Confluence version 11 to 12. Product opens the review.">
</td>
<td valign="top">

**What changes for the developer?**

The January 8 deadline protects seven days of customer testing. The compatibility decision on the epic gives the engineer a concrete test to write. Check that an existing v1 client can still read the response.

**What stays with Product?**

Version 11 allowed imports without an ID. Version 12 needs review. Ask Product whether those imports should still succeed before adding a rejection rule.

</td>
</tr>
</table>

*These captures show the built app running locally with fictional Jira and Confluence data.* [View the full issue panel](docs/images/issue.png) · [View the project page](docs/images/project.png)

## Built on Forge

[Codegeist 2026](https://codegeist2026.devpost.com/) · **Apps for Software Teams** · **Best app with Atlassian MCP** · **Best Agents**

Preface uses TypeScript, React, Forge Custom UI and hosted key-value storage. The [Forge manifest](manifest.yml) connects a [reusable Rovo skill](skills/understand-jira-work/SKILL.md) (`rovo:skill`) and an external MCP server (`rovo:mcp`) to one read-only action, **Get work context**.

The action and the Jira issue panel share the same lookup. Both check Jira and Confluence access as the caller. An agent can flag a changed source, but only Product can mark it reviewed in Preface.

[Local setup and tests](docs/development.md) · [Agent contract](docs/architecture.md#agent-contract) · [Privacy](docs/privacy.md) · [Support](https://github.com/CloudyBae/preface/issues)
