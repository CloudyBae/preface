# Preface

**The business reason behind a Jira ticket, for the engineer and the coding agent working on it.**

[Try Preface as a judge](FOR-REVIEWERS.md) · [Connect Codex](docs/development.md#connect-a-coding-agent) · [How it works](docs/architecture.md) · [Codegeist entry](docs/devpost.md)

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

## Give your coding agent the same context

With [Preface connected](docs/development.md#connect-a-coding-agent), try asking Codex to plan the work for a ticket. For the example below, version 11 allowed missing IDs. Version 12 is awaiting review.

<table>
<tr>
<td width="53%" valign="top">
<img src="docs/images/source-review.gif" alt="An engineer refreshes the ticket, sees Confluence change from version 11 to 12 and opens Review.">
</td>
<td valign="top">

**A useful prompt**

> Plan the implementation of TITLE-2. Check Preface for constraints and flag anything I should confirm before coding.

**What to look for**

- Protect the seven-day validation window.
- Keep the v1 response format compatible.
- Ask whether imports without an ID should still succeed.

The read-only tool returns structured facts and source versions under the caller’s permissions. The coding agent uses those facts to propose a plan.

</td>
</tr>
</table>

*These captures show the built app running locally with fictional Jira and Confluence data.* [View the full issue panel](docs/images/issue.png) · [View the project page](docs/images/project.png)

## Brief a Rovo agent

[Understand Jira work](skills/understand-jira-work/SKILL.md) helps an engineer decide what to confirm before coding. This native Rovo skill uses the same read-only action as the MCP tool and respects the caller’s permissions. [Try it with a ticket](FOR-REVIEWERS.md#try-the-rovo-skill).

## Built on Forge

[Codegeist 2026](https://codegeist2026.devpost.com/) · **Apps for Software Teams** · **Best app with Atlassian MCP** · **Best Agents**

Preface uses TypeScript, React, Forge Custom UI and hosted key-value storage. The [Forge manifest](manifest.yml) exposes one `rovo:mcp` tool. The Jira panel and the tool share the same lookup and permission checks.

[Local setup and tests](docs/development.md) · [Agent contract](docs/architecture.md#agent-contract) · [Privacy](docs/privacy.md) · [Support](https://github.com/CloudyBae/preface/issues)
