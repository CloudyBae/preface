# Preface verification map

The [manifest](../../../../manifest.yml) declares a Jira project page, issue panel and read-only MCP tool. The public app ID is a placeholder. Use a registered installation for hosted checks.

## Running and reading results

Run `.agents/skills/verify-preface/verify.mts local` for automated evidence. Run `.agents/skills/verify-preface/verify.mts all` to include the outstanding hosted checks. Inspect each drive's result and named assertions. A passing local suite covers its exercised cases with synthetic providers. Keep a failed assertion, unattempted scenario, missing capability and unavailable personal installation distinguishable in the release record.

## Features and evidence

| Surface | Public operations | Verification |
|---|---|---|
| Jira project page and issue context | Active sprints, Entire project, Add/edit/remove, ticket scope and source review | [Browser](browser.md), [hosted Jira](live-forge.md) |
| Workspace resolver | Load, save, remove, review and confirm association. Validate inputs, check caller access and resolve applicability | [Resolver](resolver.md), [hosted permissions and persistence](live-forge.md) |
| Native issue creation callback | Product initiates creation and confirms association. Engineer reads the resulting reason | [Local handoff](issue-handoff.md), [native modal and actual issue](live-forge.md) |
| Issue context action | Request permitted business facts for one Jira key and check for writes | [Local action](agent-context.md) |
| Native Rovo skill | Brief an engineer on one issue, preserving the caller’s access and source uncertainty | [Action inputs](agent-context.md), [Rovo selection](live-agent.md#native-rovo-skill) |
| External agent tool | Discover Preface and retrieve authorized context by key from Codex desktop or its VS Code extension | [Client procedure](live-agent.md) |

## Acceptance crosswalk

Use the case numbers below to match local checks to the [hosted Jira](live-forge.md) and [Codex](live-agent.md) procedures. Check hosted results separately for each installation.

| Acceptance case | Local starting point | Hosted check |
|---|---|---|
| AT01 Fresh project and Jira-only CRUD | browser, resolver | live-forge |
| AT02 Portfolio, dates, status, decisions and sources | browser | live-forge |
| AT03 Sibling scopes and shared edits | browser, resolver | live-forge |
| AT04 Direct precedence, moved issue and one-hop limit | browser, resolver | live-forge |
| AT05 Sprint data completeness and fallback | [Sprint reasons, recovery and coverage](../../../../tests/e2e/sprint.test.cts), resolver | live-forge |
| AT06 Changed source and explicitly linked work | browser, resolver | live-forge |
| AT07 Cancellation, stale acknowledgment and persistence | browser, resolver | live-forge |
| AT08 Typo-only update and revoked source | browser, resolver | live-forge |
| AT09 Unlinked commitment, native creation, confirmation, engineer readback | browser, issue-handoff, resolver | live-forge, live-agent |
| AT10 Project-wide entry after creation | issue-handoff, resolver | live-forge |
| AT11 Authorization at mutation and response boundaries | [Refused edits and review](../../../../tests/e2e/refused-write.test.cts), resolver | live-forge |
| AT12 Validation, outages and project limits | browser, resolver, issue-handoff | live-forge |
| AT13 Keyboard, compact panel and repeated input | browser | live-forge |
| AT14 Clean install and judge path | requires installation | live-forge |
| AT15 Real client retrieval and edited reason | agent-context checks the handler only | live-agent |
| AT16 Same-caller panel and tool parity | browser, resolver, agent-context | live-agent |
| AT17 Machine-readable source freshness | resolver, agent-context | live-agent |
| AT18 Caller, consent and installation isolation | resolver, agent-context | live-agent |
| AT19 Read-only input, output and hostile prose | agent-context checks read-only behavior | live-agent |
| AT20 Empty, partial and unavailable | browser, resolver, agent-context | live-agent |
| AT21 Agent uses the retrieved evidence | requires client | live-agent |
