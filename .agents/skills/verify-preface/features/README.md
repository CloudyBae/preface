# Preface verification map

## Baseline

Use the checkout and tool versions described in the [verifier guide](../SKILL.md). The manifest contains Jira project and issue placements backed by the workspace resolver, a locally testable read-only issue context action, and a local Rovo MCP candidate for that action. The checked-in app ID is a placeholder; neither that value nor the candidate proves registration, installation or live client discovery. Preface's five human experiences share the Jira placements.

## Running and reading results

Run `.agents/skills/verify-preface/verify.mts local` for automated evidence. Run `.agents/skills/verify-preface/verify.mts all` to include the outstanding hosted checks. Inspect each drive's result and named assertions. A passing local suite covers its exercised cases with synthetic providers. Keep a failed assertion, unattempted scenario, missing capability and unavailable personal installation distinguishable in the release record.

## Features and evidence

| Surface | Public operations | Verification |
|---|---|---|
| Jira project page and issue context | Active sprints, Entire project, Add/edit/remove, ticket scope and source review | [Browser](browser.md), [hosted Jira](live-forge.md) |
| Workspace resolver | Load, save, remove, review and confirm association. Validate inputs, check caller access and resolve applicability | [Resolver](resolver.md), [hosted permissions and persistence](live-forge.md) |
| Native issue creation callback | Product initiates creation and confirms association. Engineer reads the resulting reason | [Local handoff](issue-handoff.md), [native modal and actual issue](live-forge.md) |
| Issue context action | Request permitted business facts for one Jira key and check for writes | [Local action](agent-context.md) |
| External agent tool | Discover Preface and retrieve authorized context by key from Codex desktop or its VS Code extension | [Client procedure](live-agent.md) |

## Acceptance crosswalk

Each row names the evidence route. The hosted procedures specify the remaining release observations, including cases without local assertions. P0-01 through P0-10 refer to the [product specification](../../../../PREFACE-PRD.md). P0-11 follows its [AI amendment](../../../../PREFACE-AI-CONTEXT.md).

| Acceptance case | P0 requirements | Local starting point | Hosted gate |
|---|---|---|---|
| AT01 Fresh project and Jira-only CRUD | 01, 03, 07, 09 | browser, resolver | live-forge |
| AT02 Portfolio, dates, status, decisions and sources | 01, 03, 07 | browser | live-forge |
| AT03 Sibling scopes and shared edits | 01, 02, 04, 05 | browser, resolver | live-forge |
| AT04 Direct precedence, moved issue and one-hop limit | 02, 05 | browser, resolver | live-forge |
| AT05 Sprint data completeness and fallback | 04, 10 | [Sprint reasons, recovery and coverage](../../../../tests/e2e/sprint.test.cts), resolver | live-forge |
| AT06 Changed source and explicitly linked work | 04, 05, 06 | browser, resolver | live-forge |
| AT07 Cancellation, stale acknowledgment and persistence | 06 | browser, resolver | live-forge |
| AT08 Typo-only update and revoked source | 06, 09 | browser, resolver | live-forge |
| AT09 Unlinked commitment, native creation, confirmation, engineer readback | 02, 08, 09, 11 | browser, issue-handoff, resolver | live-forge, live-agent |
| AT10 Project-wide entry after creation | 02, 08 | issue-handoff, resolver | live-forge |
| AT11 Authorization at mutation and response boundaries | 07, 09 | [Refused edits and review](../../../../tests/e2e/refused-write.test.cts), resolver | live-forge |
| AT12 Validation, outages and prototype limits | 01, 07, 10 | browser, resolver, issue-handoff | live-forge |
| AT13 Keyboard, compact panel and repeated input | 03–08, 10 | browser | live-forge |
| AT14 Clean install and judge path | 03–10 | requires installation | live-forge |
| AT15 Real client retrieval and edited reason | 11 | agent-context checks the handler only | live-agent |
| AT16 Same-caller panel and tool parity | 02, 05, 11 | browser, resolver, agent-context | live-agent |
| AT17 Machine-readable source freshness | 06, 11 | resolver, agent-context | live-agent |
| AT18 Caller, consent and installation isolation | 09, 11 | resolver, agent-context | live-agent |
| AT19 Read-only input, output and hostile prose | 11 | agent-context checks read-only behavior | live-agent |
| AT20 Empty, partial and unavailable | 10, 11 | browser, resolver, agent-context | live-agent |
| AT21 Agent uses the retrieved evidence | 11 | requires client | live-agent |

## Toolkit paths

- `.agents/skills/verify-preface/`
- `tests/`

Teamwork Graph suggestions and other deferred features have no MVP release gate.
