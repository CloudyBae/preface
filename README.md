# Preface

**The business context behind a Jira ticket, in Jira, Rovo and your coding agent.**

[Try Preface](FOR-REVIEWERS.md) · [Connect Codex](docs/development.md#connect-a-coding-agent) · [Use the Rovo skill](FOR-REVIEWERS.md#try-the-rovo-skill) · [How it works](docs/architecture.md)

> Plan the implementation of TITLE-6.

![Codex CLI calls Preface for TITLE-6, explains the deadline, flags a changed requirement and proposes a TypeScript compatibility test.](docs/images/preface-codex-live.gif)

*Recorded in Codex CLI with a non-admin engineer on Preface DEV. The replay is sped up and omits private details. All ticket data is fictional.*

The engineer gave Codex a ticket key. A standing project instruction told it to look up Jira work in Preface. One read through Atlassian MCP changed the plan in three ways.

- **Deadline.** Client A needs seven days to validate imports before January 15. That makes January 8 the API release date.
- **Regression test.** The parent epic says v1 responses must stay compatible. Codex proposed checking the entire response against the existing fixture, even when a title has an external ID.
- **Open question.** The linked requirements page changed. Should an import without an ID still succeed?

Codex proposed the test in chat. It made no edits and ran no tests.

## What the engineer sees in Jira

**TITLE-6, Validate catalog import batches**, has an empty description. Open **Apps → Preface → Why this matters** to see the ticket’s own requirements, the commitments it inherits from **TITLE-1**, and the wider project objective.

![An engineer opens the issue panel and finds an inherited release date, the reason for it and a compatibility decision.](docs/images/engineer.gif)

In Rovo, an agent with [Understand Jira work](skills/understand-jira-work/SKILL.md) can use the same read-only **Get work context** action. Try asking “Why does TITLE-6 matter, and what should I confirm before I start?”

## What Product needs to decide

The saved requirement says external IDs are optional. The current Confluence page says they’re required. Preface flags the change from version 1 to version 4 and shows which tickets may be affected.

![Product opens a review. The demo compares the saved rule with the revised Confluence wording.](docs/images/requirement.gif)

*The recording combines two views. Preface detects the version change. Product decides whether to update the rule.*

## Record the reason once

On the [Jira project page](docs/images/project.png), Product can link existing work or [create an issue from a commitment](FOR-REVIEWERS.md#create-work-from-a-commitment). Attach a deadline to the epic and its immediate children inherit the same explanation.

![Two tasks in the active sprint share the customer validation window recorded on the epic.](docs/images/sprint-work.png)

## Built on Atlassian Forge

Preface uses TypeScript, React, Forge Custom UI and Forge hosted storage. The [manifest](manifest.yml) connects a reusable Rovo skill (`rovo:skill`) and an MCP server (`rovo:mcp`) to one Forge action. The action and Jira issue panel share the same lookup and check Jira and Confluence access as the caller.

[Codegeist 2026 entry](docs/devpost.md) · [Local setup and tests](docs/development.md) · [Agent contract](docs/architecture.md#agent-contract) · [Privacy](docs/privacy.md) · [Support](https://github.com/CloudyBae/preface/issues)
