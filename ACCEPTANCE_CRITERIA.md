# Verification checklist

These are manual acceptance targets. A checkmark should represent an observed result. Use only personal demo data, real generated issue keys and the page ID from your site. Keep credential values out of logs.

## Fixture

Create Title Management Platform as a company-managed Scrum project, an epic Client A onboarding, two child tasks Add external IDs and Validate API, and one unrelated task Improve logging. Start a sprint with the tasks. Publish a normal Confluence page named Client A requirements with the sentence “External IDs are optional for Client A.” Keep its actual numeric ID and version.

| Type | Title and reason | Applies to |
|---|---|---|
| Objective | Automate title matching. Reduce manual reconciliation. | Entire project |
| Commitment | API release, Jan 8 2027. Give Client A seven days to validate. | Epic |
| Commitment | Client A onboarding, Jan 15 2027. Begin automated imports. | Epic |
| Requirement | Provide external IDs. Match titles across catalogs. | First child plus the Confluence page |
| Decision | Preserve v1 responses. Existing consumers still depend on them. | Epic |
| Reference | Rollout plan. Coordinate client validation. | Epic plus a safe example HTTPS URL |

The artwork uses TITLE-100, TITLE-102, TITLE-108 and v11/v12 for illustration. Actual keys and versions will differ. Use the first child only to test direct versus inherited scope. Link the second child later to reproduce the two-ticket review mockup.

## P0 acceptance

- [ ] Fresh install opens without IDs from the developer site. Jira-only project supports an objective and an HTTPS link.
- [ ] Project admin can create, modify, reload and remove an item. A non-admin cannot write, including by calling the resolver directly.
- [ ] Both children inherit the two commitments and decision. Only the first gets the direct requirement. The unrelated task gets project background alone. A direct plus parent match renders once.
- [ ] Active sprints includes the expected tasks and rationale. Entire project includes future plans. An empty or inaccessible sprint has a useful fallback.
- [ ] Product records a customer commitment as No work linked yet. Check Entire project includes it and active sprint, issue and agent responses exclude it. Product opens Jira creation in the correct project. Cancel before creation leaves no issue. Complete then confirm a new link. Cancelling confirmation leaves the created issue intact and the commitment unlinked. Retry a failed association without creating a second issue. Confirm direct relevance after saving. Repeat creation from a project-wide entry and verify it stays project-wide.
- [ ] Use a second personal demo account with project browse and ordinary Jira Create Issues permission, without Administer Projects. Start on the active board, find the rationale, date and source, and open the issue. No Preface create action is available. A direct association attempt is denied with unchanged storage.
- [ ] Publish “External IDs are required for Client A.” Refresh. The project and linked ticket show a review warning. A typo-only change also triggers the neutral warning.
- [ ] Review one revision and publish another before clicking acknowledge. Reject the stale acknowledgment. Refresh, inspect the latest source and acknowledge it. The new baseline persists. The ticket text is unchanged.
- [ ] Remove Confluence permission for another test viewer. The source title, URL, rationale, version and body remain absent from their response. A missing connection does not clear a warning as reviewed.
- [ ] Restrict a linked issue or use another project. Verify no restricted keys or metadata appear. Check stale-edit and cross-project save attempts. An authorization failure must not mutate stored context.
- [ ] Test keyboard-only operation, small issue panel, long labels, missing page, duplicate key, offline error, refresh and no double creation.
- [ ] Repeat the judge instructions against a clean production installation. Record environment, build, results and outstanding failures.

## Optional user evaluation

Use two comparable fictional projects. Ask three to five engineers to answer equivalent questions with normal Jira and with Context. Alternate which tool is first. Ask who needs the work, why the date matters, which requirement applies, where the authoritative source lives, whether it changed and which other work depends on it.

Record correct answers, time to correct answer, page switches, missed edits, questions to colleagues and time for Product to enter a commitment. Exploratory goals are 30% lower median time without reduced accuracy, no missed deliberate edit and under one minute to add a commitment. These are proposed benchmarks, not measured outcomes. Report the sample size and failures.

## Coding-agent retrieval acceptance

The [official amendment](PREFACE-AI-CONTEXT.md) adds P0-11 to the existing MVP. Each case below is open. Record the app installation and environment, caller role, actual client-visible tool name and sanitized evidence. Keep the invocation trace separate from the answer.

- [ ] **AT15 · Real Codex client**. Discover and invoke in a fresh Codex VS Code thread outside the fixture docs. Record the discovered name and sanitized call. A unique Preface-only reason and its later edit must appear on separate calls for the same real key without editing Jira or pasting context.
- [ ] **AT16 · Relevance parity**. Compare the issue panel and raw tool result as the same caller for child, sibling, unrelated issue and grandchild. Check direct precedence, one-hop inheritance, deduplication, project background and unrelated-client exclusion.
- [ ] **AT17 · Source freshness**. Read before and after a real page edit including a typo. Check exact versions and neutral uncertainty, verify two reads preserve the baseline and human acknowledgment changes the next result.
- [ ] **AT18 · Caller and installation isolation**. Exercise an authorized non-admin, restricted or nonexistent issue, revoked page, missing app consent and separate project/installation controls. Compare sanitized raw errors and results. Never disclose restricted metadata or hidden counts or use broader credentials.
- [ ] **AT19 · Read-only input and output**. Accept one issue_key string only. Reject extra fields, multiple keys and mutation inputs. Verify instruction-like authored text stays data and neither Preface storage, review state nor Jira/Confluence changes.
- [ ] **AT20 · Failure states**. Observe authorized empty, background only, incomplete dependency lookups and failed client connection separately. The agent must report uncertainty without inventing constraints or implying none exist.
- [ ] **AT21 · Developer outcome**. Give the real key and the approved standing retrieval instruction only. Capture tool invocation separately from the agent answer. Require the date rationale, a v1 regression test, and a precise unresolved optional-versus-required question before implementation.

## Local verification

Each row records a locally verified outcome with fictional services. The candidate is the first 12 characters of the verifier’s copied source digest. Use the linked tests at that revision to reproduce it. The hosted checklist above stays open until someone observes the installed app.

| Candidate | Role | Observation | Evidence |
|---|---|---|---|
| 0b4d883e3e25 | Engineer | A page outage signaled partial context and preserved an independent commitment. A hidden association caused no warning. | [Resolver](tests/source-access.test.cts) and [panel](.agents/skills/verify-preface/browser.test.ts) |
| 6361204cbaa1 | Engineer and Product | A failed Jira search hid unverified entries. Refresh restored the linked reason and cleared the warning. Product could retry a pending link. | [Resolver](tests/context.test.cts), [panel](.agents/skills/verify-preface/browser.test.ts) and [retry](tests/e2e/association-retry.test.cts) |
| fcd287024abd | Product | With Confluence unavailable, Product created, edited, reloaded and removed an objective and an HTTPS reference. The revised URL persisted. | [Chrome](.agents/skills/verify-preface/browser.test.ts) and [resolver](.agents/skills/verify-preface/resolver.test.ts) |
| fa16d6156958 | Engineer | Entire project led with the project objective. Both customers’ dates, statuses, reasons, evidence and Jira links stayed together. Undated work stayed visible. | [Project view](tests/e2e/project.test.cts) |
| 6a391a55649f | Engineer | An epic edit changed the reason on both children. The logging ticket showed only project background and explained that it had no visible ticket rationale. | [Ticket panels](tests/e2e/ticket.test.cts) and [access](.agents/skills/verify-preface/resolver.test.ts) |
| f914d1a7d0a1 | Engineer | A commitment linked to the ticket and its parent appeared once, marked Direct, in both the response and the panel. | [Ticket panel](tests/e2e/ticket.test.cts) |
| 53d2894aaf32 | Engineer | Refresh replaced the former parent’s reason with the new one. The grandparent’s reason stayed out of the response and the panel. | [Ticket refresh](tests/e2e/ticket.test.cts) |
| 249d800f6674 | Engineer | Active sprints showed both applicable reasons on one task and only the shared epic reason on its sibling. Each opened its own Jira route. Future work stayed out and an unreadable source never implied missing rationale. | [Active work](tests/e2e/sprint.test.cts) |
| 02a193017dea | Engineer | An empty sprint and a failed query each opened Entire project with a different explanation. A future commitment remained visible on load and after losing active work during refresh. A deliberate project selection survived recovery. | [Sprint recovery](tests/e2e/sprint.test.cts) and [resolver](.agents/skills/verify-preface/resolver.test.ts) |
| d130168a5707 | Engineer | Preface distinguished a complete 50-issue result from a continuing page. A partial result gave the visible count and limit before the first task. Excess rows stayed out and invalid markers fell back to the project. | [Coverage](tests/e2e/sprint.test.cts) and [page limits](.agents/skills/verify-preface/resolver.test.ts) |
| e3d9fb9fe2f3 | Product and engineer | Product saved a commitment with No work linked yet. After reload, Entire project retained the type, scope and reason. A populated sprint, the engineer’s ticket and its raw response excluded the commitment before linking. | [Commitment handoff](tests/e2e/handoff.test.cts) |
| ed03b7c21a4d | Product | The simulated Jira bridge received two different originating projects and safe summaries. Confirmation linked the returned issue directly. A foreign issue left storage unchanged. | [Issue handoff](tests/e2e/handoff.test.cts), [page-backed work](tests/e2e/association-retry.test.cts) and [resolver checks](tests/context.test.cts) |
| de93c953ab4d | Product | Canceling the simulated Jira dialog produced no issue. Canceling the association after creation kept one Jira result, no link and the original Preface revision after reload. | [Both cancellation points](tests/e2e/handoff.test.cts) |
| 77c0257e362b | Product | Product recovered the same issue after Jira and Confluence outages. Repeating a saved link after a lost response attempted no more writes and preserved a later edit. | [Association retries](tests/e2e/association-retry.test.cts) |
| 907c0e056389 | Product and engineer | Product verified a project-wide objective after a wrong-project result was refused. Both the new issue and unrelated logging work retained that background after reload, for explicit and legacy scopes. | [Project background](tests/e2e/project-creation.test.cts) |
| c2ab73cd5935 | Engineer | Active sprints led to the confirmed issue and its direct reason and source after reload. Neither view offered creation. An attempted direct link was denied with storage and revision unchanged. | [Engineer handoff](tests/e2e/handoff.test.cts) |
| 13fddbdd6eea | Product and engineer | Denied writes left the entry, revision and write count unchanged. After page access was revoked, the responses omitted the saved version, owner, date, title and reason. The same pair of issues linked after both belonged to this project. | [Write permissions](tests/context.test.cts) |
| 26966106e01a | Product | An invalid entry kept its draft and left storage unchanged. After Product changed only the unsafe URL, the same objective appeared on the ticket as project background. Missing keys never widened a linked entry. Preface rejected the ninth issue and the 26th entry. | [Editor](tests/e2e/editor.test.cts), [validation](tests/validation.test.cts), [limits](.agents/skills/verify-preface/resolver.test.ts) |
| ff17d037e07e | Product | An obsolete save left the newer commitment and revision intact. The draft stayed visible. After refresh, Product reconciled the change and saw the corrected entry on reload. | [Stale edit](tests/e2e/stale-edit.test.cts) |
| dc96521dddee | Engineer | A version-only change triggered a neutral warning with both versions on the project, sprint and related ticket. The review distinguished explicit work from inheriting children, stayed pending on return and left the unrelated ticket clear. A missing baseline stayed unverified. | [Source warnings](tests/e2e/source-warning.test.cts), [version rules](tests/unit/context.test.cts) |
| 75878a26e862 | Engineer | A version-only change triggered a neutral warning with both versions on the project, sprint and related ticket. The review distinguished explicit work from inheriting children even with no sprint examples, stayed pending on return and left the unrelated ticket clear. A missing baseline stayed unverified. | [Source warnings](tests/e2e/source-warning.test.cts), [version rules](tests/unit/context.test.cts) |
| a7cca4228052 | Product and engineer | Canceling, changing only the owner and attempting a stale acknowledgment preserved both review baselines. Only the chosen entry advanced after confirmation. Fresh issue panels showed one reviewed entry and one pending on the same page. | [Acknowledgment journey](tests/e2e/acknowledgment.test.cts) |
| 89a5703fb73d | Engineer | Refreshing an open review after page denial or an outage removed the private details from the response and both screens. Independent context remained readable. Restoring access preserved the pending update without reopening it. A disconnected review also cleared on failure. | [Source access](tests/source-access.test.cts) and [review refresh](tests/e2e/review-access.test.cts) |
| de9e11f1530c | Product and engineer | Product opened Jira from a source review on the project and in the issue panel, confirmed a new link and reopened the pending review. Canceling in Jira left it unchanged. Engineers saw no Preface creation control in either review. | [Create a follow-up](tests/e2e/review-follow-up.test.cts) |
| 24b83f5cb060 | Product and engineer | At 320 pixels, both roles reached the review heading without horizontal overflow. Back during a slow refresh returned to the second of two same-title warnings. Repeated activation sent one acknowledgment and returned Product to the ticket heading. | [Keyboard review](tests/e2e/review-keyboard.test.cts) |
| 298996fa1c27 | Engineer | The unregistered action returned one authorized fact with status, provenance and both versions. Repeated successful, partial and denied reads left stored data unchanged. A missing caller, a different installation, denied project access and a mismatched Jira key each returned no facts. | [Action checks](tests/agent.test.cts), [local procedure](.agents/skills/verify-preface/features/agent-context.md) |
| 23ed6210ce19 | Engineer | Two synthetic installations used the same project ID and issue key. One caller saw only the correct marker in each, and another could read the second project while the first remained unavailable. | [Project and installation checks](tests/agent-isolation.test.cts) |
| 56fed4e3f97a | Engineer | A valid key returned the seeded logging commitment. Invalid shapes, multiple keys, numeric IDs, overrides and mutation input returned no facts and triggered no provider or storage operations. | [Single-key contract](tests/agent-input.test.cts) |
| cb9aa31b93a0 | Engineer | The built issue panel and raw action matched independent expectations for a child, its sibling, an unrelated issue and a grandchild. The shared commitment was direct once on the child. Neither channel exposed unlinked plans or a mixed-access key. | [Panel and action](tests/e2e/agent-panel.test.cts) |
| 451b39971c93 | Product and engineer | The same synthetic engineer read a project marker before and after Product confirmed the new issue. The unlinked commitment became direct exactly once, only after confirmation. | [Agent confirmation](tests/e2e/agent-confirmation.test.cts) |
| d6cc3f5e141e | Product and engineer | A reviewed page changed from version 10 to 12. Two reads kept the same pending versions and saved state. Product could acknowledge only version 12. The next engineer read showed it reviewed with the original rationale. Missing or invalid baselines returned the current version with an unverified status and no reviewed version. | [Source freshness](tests/agent.test.cts) |
| 0ba6ab6a73d6 | Product and engineer | A simulated missing grant, restricted issue and missing issue returned no facts. Jira revocation preserved the engineer’s other project and Product’s view. Page denial removed only the protected fact. All facts returned with access. A privileged test credential worked separately and remained unused. | [Caller access](tests/agent-access.test.cts) |
| d5e51544143f | Engineer | Empty results and project background remained distinct. When a page or association query failed, independent facts survived with partial status. A storage failure after successful Jira checks and a Jira outage both returned unavailable. Recovery restored the same ticket facts. | [Retrieval states](tests/agent-availability.test.cts) |
| daeb3ac4efa1 | Developer | Forge lint accepted the MCP manifest. The bundled action returned no facts without a caller and installation. Tool discovery, consent and retrieval in VS Code remain unverified. | [Setup](docs/SETUP.md), [live checks](.agents/skills/verify-preface/features/live-agent.md) |
