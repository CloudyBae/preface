# Preface for Codegeist 2026

**Apps for Software Teams** · **Best app with Atlassian MCP** · **Best Agents**

## What inspired it

An engineer opens a ticket that says “Add external IDs.” The customer is going live on January 15, so January 8 looks like a flexible deadline. What the ticket leaves out is that the customer needs all seven days to validate the API.

Product knows the reason. The engineer is working from the sprint board. Their coding agent may have even less context.

## What Preface does

Product records a commitment once on the onboarding epic. The reason appears beside the relevant sprint work and on each immediate child. A requirement linked directly to one ticket stays specific to that work. Project objectives explain the wider goal.

Product can create a Jira issue from a commitment and confirm the link. When a linked Confluence page changes, Preface flags the reviewed and current versions. A person decides whether the requirement changed.

## Built on Atlassian Forge

Preface uses TypeScript, React and Forge Custom UI for a Jira project page and issue panel. A Forge resolver checks access to Jira and same-site Confluence as the viewer. Forge key-value storage holds the project context and the last reviewed page version for each entry. Jira handles issue creation through its native dialog.

## How it uses Atlassian MCP

Preface exposes **Get work context** through `rovo:mcp`. A coding agent supplies one issue key and receives structured facts, their origins and source review states. The tool uses the same resolution rules and caller permissions as the Jira issue panel.

In a development installation, a non-admin engineer's Codex client retrieved seven entries for one fictional ticket. It surfaced the validation window and v1 compatibility constraint, and raised a question about whether an import without an external ID should still succeed.

## How Rovo agents use Preface

The native `rovo:skill` module packages **Understand Jira work**. It gives Rovo agents a procedure for turning a ticket key into an engineering brief. Its only dependency is the same read-only `get-work-context` action used by MCP. The skill tells the agent to separate the ticket’s own requirements from inherited decisions, recommend a regression test and raise unresolved questions with Product. A newer Confluence version alone cannot settle whether an import should be rejected.

[Install and test Preface](../FOR-REVIEWERS.md) · [Configure the MCP client](development.md#connect-a-coding-agent) · [Codegeist rules](https://codegeist2026.devpost.com/rules)
