# Read-only issue context action

A permitted caller can retrieve the reasons for one Jira issue, including where each reason came from. The action shares the issue panel’s access and applicability checks.

proof: observable
entry_point: getWorkContext with one issue_key and a simulated Forge invocation

## Sub-features

- Require one issue key and reject caller-supplied identity. source: src/read-issue-context.ts#issueKeyFromPayload
- Validate the caller and installation before loading the workspace. source: src/read-issue-context.ts#readIssueContext
- Read Jira, storage and Confluence through the same workspace path as the panel. source: src/index.ts#execute
- Return permitted facts, their origin and available source evidence. source: src/read-issue-context.ts#projectEntry

## How to get to it (user POV)

The action is available to the local test harness. The [client procedure](live-agent.md) covers asking Codex desktop or its VS Code extension for the business context of a ticket once the tool is enabled.

## Driving it with Preface verification

Run `.agents/skills/verify-preface/verify.mts drive agent-context` from a prepared checkout. Inspect the named results in the evidence directory. Compare the response to the authorized facts and the complete stored state before and after repeated reads. Check the recorded provider operations for writes. Jira’s issue search uses a read-only POST.

Compare a Jira permission denial with a missing issue. Both should give the same response, including status, with no private identifiers or facts. Check missing consent separately. Remove the engineer’s project access, verify that another project and Product still work, then restore access. For page-only denial the independent Jira fact must remain visible with no clue to the protected entry. Check that the app credential works in a separate control and stays unused during the action.

Try a mismatched installation and compare these results on an authorized ticket.

- A successful empty lookup has no entries. Project background keeps its project origin.
- During a page outage or a failed association search, expect a partial result containing only independently verified facts.
- With Jira still available, make the storage read fail. Expect an unavailable result with no entries. Restore storage and check the original fact again. A Jira outage should also return unavailable.

A disconnected client produces no tool result. Check that separately in the [live client](live-agent.md).

Use one caller across two project keys and two synthetic installations. The installations deliberately share a Jira issue key and project ID. Compare each result with the independently seeded fact for that project and site. Check that a reader authorized only for the second project cannot read the first.

Compare the one-key request with the same request delivered by Forge with its module, site and access metadata. Both should resolve for the same authorized caller. A malformed envelope or a mismatch with the trusted module must return no facts. Remove the trusted principal or change the installation while leaving the payload intact. Require refusal before any provider call.

Repeat with optional Rovo metadata. Supply a different ticket in the page context, with and without an opaque context token. Only the explicitly requested ticket can select work. Check that the metadata never appears in the response. Missing authorization, conflicting page kinds and attempted identity overrides must fail before any read.

Submit a valid key, then try a numeric issue ID, multiple keys, an identity or site override, a URL, JQL and a mutation. Each invalid request should return no facts and cause no Jira, Confluence or storage operation.

Run `.agents/skills/verify-preface/verify.mts drive browser` for the [same-caller comparison](browser.md). The panel and action share a test installation. Check each against the expected origins and reasons, including the one-parent limit. Matching each other alone cannot rule out a shared mistake.

Change only the page version. Compare two engineer reads with the saved state. Both should report the same pending version pair and leave the stored baseline untouched. Try a stale acknowledgment as Product, then acknowledge the current version. On the next read, check the reviewed versions and the unchanged business reason. For a missing or invalid review baseline, require the current version and an unverified status. The response must omit the reviewed version.

## Gotchas

The local fixtures supply synthetic Forge identities. They cannot establish remote consent, discovery, the actual caller binding or successful external retrieval. Keep those checks open until verified on the personal site.
