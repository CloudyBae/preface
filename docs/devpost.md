# Preface for Codegeist 2026

**Apps for Software Teams** · **Best app with Atlassian MCP** · **Best Agents**

## What inspired it

An engineer picks up a Jira ticket called “Validate catalog import batches.” The customer is going live on January 15, so January 8 looks like a flexible deadline. What the ticket leaves out is that the customer needs all seven days to validate the API.

Product knows the reason. The engineer is working from the sprint board. Their coding agent may have even less context.

## What Preface does

Product records a commitment once on the onboarding epic. The reason appears beside the relevant sprint work and on each immediate child. A requirement linked directly to one ticket stays specific to that work. Project objectives explain the wider goal.

Product can create a Jira issue from a commitment and confirm the link. When a linked Confluence page changes, Preface flags the reviewed and current versions. A person decides whether the requirement changed.

## Built on Atlassian Forge

Preface uses TypeScript, React and Forge Custom UI for a Jira project page and issue panel. A Forge resolver checks access to Jira and same-site Confluence as the viewer. Forge key-value storage holds the project context and the last reviewed page version for each entry. Jira handles issue creation through its native dialog.

## How it uses Atlassian MCP

Preface exposes **Get work context** through `rovo:mcp`. A coding agent supplies one issue key and receives structured facts, their origins and source review states. The tool uses the same resolution rules and caller permissions as the Jira issue panel.

In the recorded demo, a non-admin engineer asks Codex CLI to plan TITLE-6. A standing project instruction tells Codex when to use Preface. With one read, it explains why the customer needs a week to validate imports, identifies a v1 compatibility decision inherited from the epic and flags a requirement that needs Product review.

The engineer then asks for the first regression test. Codex proposes a TypeScript test that gives a title an external ID and compares the complete v1 response with the existing fixture. It leaves a business question open for Product. Should imports without IDs still succeed? The demo shows a proposed test, with no file changes or test execution.

## How Rovo agents use Preface

The native `rovo:skill` module packages **Understand Jira work**. It gives Rovo agents a procedure for turning a ticket key into an engineering brief. Its only dependency is the same read-only `get-work-context` action used by MCP. The skill tells the agent to separate the ticket’s own requirements from inherited decisions, recommend a regression test and raise unresolved questions with Product. A newer Confluence version alone cannot settle whether an import should be rejected.

[Install and test Preface](../FOR-REVIEWERS.md) · [Configure the MCP client](development.md#connect-a-coding-agent) · [Codegeist rules](https://codegeist2026.devpost.com/rules)
