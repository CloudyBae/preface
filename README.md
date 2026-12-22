# Preface

**Give engineers and their coding agents the business context behind a Jira ticket.**

[Try Preface](FOR-REVIEWERS.md) · [Use the Rovo skill](FOR-REVIEWERS.md#try-the-rovo-skill) · [Connect Codex](docs/development.md#connect-a-coding-agent) · [Architecture](docs/architecture.md) · [Codegeist entry](docs/devpost.md)

## Why ship on January 8 if the customer goes live on January 15?

An engineer picks up **TITLE-6, Validate catalog import batches**. The Jira description is empty. Open **Apps → Preface → Why this matters** and the deadline makes sense.

![An engineer opens TITLE-6 in Jira, sees a changed source and finds the deadline and compatibility decision inherited from the onboarding epic.](docs/images/engineer.gif)

Client A needs **seven days to validate imports**. The engineer also finds a decision on the parent epic, **TITLE-1**. Existing v1 clients must still be able to read the API response. That gives the engineer a regression test to write before changing the import code.

## What the coding agent sees

The engineer [connects Codex to Preface through Atlassian MCP](FOR-REVIEWERS.md#ask-a-coding-agent) and tells it to look up Jira context when planning work. After that, the ticket key is enough.

> Plan the implementation of TITLE-6.

![Codex suggests testing v1 responses with and without IDs and asks the engineer to confirm whether IDs are still optional for Client A.](docs/images/agent-context.png)

*Excerpts from a real Codex session using a non-admin engineer account, formatted for readability. The demo uses fictional data.*

Preface returned **two entries linked directly to the ticket, four inherited from the epic and one project objective**. Codex recommended testing v1 responses with and without IDs. It also spotted a requirement that needed Product’s attention.

In **Rovo**, add the [Understand Jira work](FOR-REVIEWERS.md#try-the-rovo-skill) skill to an agent and ask “Why does TITLE-6 matter, what must stay compatible, and what should I confirm before I start?”

## Should an import without an external ID still succeed?

The saved requirement says IDs are optional. The latest Confluence page says they’re required. Preface flags the change from version 1 to version 4 and shows Product which tickets may be affected.

![Product opens the review. The saved Preface requirement says external IDs are optional and the revised Confluence page says they are required.](docs/images/requirement.gif)

*The demo combines the two views for comparison. Preface detects the version change. Product decides whether the rule has changed.*

## Where the context comes from

Product records objectives, commitments, requirements and decisions on the [Jira project page](docs/images/project.png). They can link existing work or [create an issue from a commitment](FOR-REVIEWERS.md#create-work-from-a-commitment). Link the deadline to the epic once and its child tickets inherit the same explanation.

![The sprint view shows Add external IDs and Validate the API sharing the same release commitment through their parent epic.](docs/images/sprint-work.png)

## Built on Atlassian Forge

[Codegeist 2026](https://codegeist2026.devpost.com/) · **Apps for Software Teams** · **Best app with Atlassian MCP** · **Best Agents**

Preface uses TypeScript, React, Forge Custom UI and Forge hosted storage. The [Forge manifest](manifest.yml) connects a [reusable Rovo skill](skills/understand-jira-work/SKILL.md) (`rovo:skill`) and an MCP server (`rovo:mcp`) to one read-only action, **Get work context**. The action and the Jira panel share the same lookup and check Jira and Confluence access as the caller.

[Local setup and tests](docs/development.md) · [Agent contract](docs/architecture.md#agent-contract) · [Privacy](docs/privacy.md) · [Support](https://github.com/CloudyBae/preface/issues)
