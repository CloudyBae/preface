# Preface MVP implementation plan

## Outcome And Scope

**Developer action:** None for local work. Use [Package Order](#package-order) to find the next pending slice whose local dependencies have passed.

- **Goal:** Product creates work from a commitment. Engineering and its coding agent can retrieve the same authorized rationale for that Jira issue.
- **Impact:** A developer can explain the customer deadline and compatibility constraint and identify what still needs confirmation.
- **Scope:** The [product requirements](../../PREFACE-PRD.md), [agent amendment](../../PREFACE-AI-CONTEXT.md) and [acceptance checklist](../../ACCEPTANCE_CRITERIA.md) define the Jira workspace, issue panel and one read-only agent tool.
- **Superseded shipped work:** None - retain the existing app, data and Product-led creation flow.
- **Takes over:** None.
- **Owner:** Preface repository. The package implementer owns its vertical slice; the maintainer owns integration and release evidence.
- **Status:** Implementation in progress. The [acceptance checklist](../../ACCEPTANCE_CRITERIA.md#local-verification) records local results separately from hosted qualification.
- **Hosted progress:** The owner’s personal Jira screenshots show sprint work in Preface and the issue panel. The owner also reported seeing **Add context**. Product used the project page, confirmed a Jira link and reviewed a changed Confluence page. The owner selected Codex desktop for the agent checks wherever this revision names VS Code. The second-account walkthrough and successful retrieval still need evidence.
- **Authority:** The owner approved implementation and one PR per verified package. Use fictional personal data. Exclude paid services, overage consent and production deployment.

## Package Order

Select a package by its prerequisites. Local implementation can finish before host qualification; the corresponding release test stays open. No concurrent file ownership is assigned. Package 26 requires the **local** authorization, isolation and input checks first. Those packages need the live client only for their later host observations. Treat each local and live checkpoint as a separate dependency. Reserve the engineer’s first hosted Preface use for the pre-consent proof in Package 26. Run this before the engineer opens either Jira placement, including hosted portions of Packages 16, 17, 22 and 23. Their local checkpoints can run earlier.

| Package | Outcome | Depends On | Parallel With | Developer action | Status | Host qualification |
| --- | --- | --- | --- | --- | --- | --- |
| [1. One source fails](#package-1-one-source-fails) | With one failed page lookup, the engineer still sees the independent commitment and an explicit partial result without protected page details. | Existing ticket panel | None | None | Verified locally | Personal Jira + Confluence · pending |
| [2. One Jira lookup fails](#package-2-one-jira-lookup-fails) | When Jira rejects an association search, the raw response marks the lookup partial and retains the independent authorized commitment while omitting every entry and identifier whose visibility depended on that search. | 1 | None | None | Verified locally | Personal Jira · pending |
| [3. Manage an entry without Confluence](#package-3-manage-an-entry-without-confluence) | Product can create, edit, reload and remove an entry using Jira alone. | Existing authoring UI; personal Jira installation for live | None | None | Verified locally | Personal Jira · pending |
| [4. Find the customer deadline](#package-4-find-the-customer-deadline) | From Entire project, the engineer can identify which customer needs the earlier release, its date, rationale, source and known linked work. | Existing project view | None | None | Verified locally | Personal Jira · pending |
| [5. Inherit the epic’s reason](#package-5-inherit-the-epics-reason) | One edit to an epic commitment changes the reason on both immediate children and leaves the unrelated logging ticket with project background only. | 1, 2 | None | None | Verified locally | Personal Jira · pending |
| [6. Prefer a direct link](#package-6-prefer-a-direct-link) | An entry linked to both child and parent appears once on the child as direct. | 5 | None | None | Verified locally | Personal Jira · pending |
| [7. Stop at the immediate parent](#package-7-stop-at-the-immediate-parent) | After reparenting a ticket, refresh shows only facts applicable through its new immediate parent. | 5 | None | None | Verified locally | Personal Jira · pending |
| [8. Explain active work](#package-8-explain-active-work) | In Active sprints, an engineer sees why a visible task matters without unrelated future-client work. | 4, 5 | None | None | Verified locally | Personal Jira · pending |
| [9. Recover from unavailable sprint data](#package-9-recover-from-unavailable-sprint-data) | When the sprint query fails or returns no work, the workspace opens Entire project with the correct explanation. | 8 | None | None | Verified locally | Personal Jira · pending |
| [10. Disclose truncated sprint results](#package-10-disclose-truncated-sprint-results) | A capped sprint result identifies its list as partial before the reader relies on it. | 8 | None | None | Verified locally | Personal Jira · pending |
| [11. Record work before a ticket exists](#package-11-record-work-before-a-ticket-exists) | Product saves a commitment as No work linked yet and finds it only in Entire project. | Existing scope support | None | None | Verified locally | Personal Jira · pending |
| [12. Create and confirm the first issue](#package-12-create-and-confirm-the-first-issue) | Product opens Jira creation in the originating project with the expected safe summary and no seeded restricted value, then confirms the returned same-project issue as a direct association. | 11 | None | None | Verified locally | Personal Jira · pending |
| [13. Cancel safely](#package-13-cancel-safely) | Canceling leaves Jira and Preface in the state appropriate to the point of cancellation. | 12 | None | None | Verified locally | Personal Jira · pending |
| [14. Retry only the association](#package-14-retry-only-the-association) | Following delayed indexing or an ambiguous save response, retry links the existing issue exactly once. | 12 | None | None | Verified locally | Personal Jira · pending |
| [15. Preserve project background](#package-15-preserve-project-background) | Creating from a project-wide objective preserves its applicability to both the new issue and the unrelated logging ticket. | 12 | None | None | Verified locally | Personal Jira · pending |
| [16. Hand the ticket to Engineering](#package-16-hand-the-ticket-to-engineering) | Starting at the active board, the non-admin engineer reaches the newly created ticket’s rationale with no Preface create control; a direct attempt by that account to attach work is refused with identical stored state and revision. | 8, 12 | None | Second personal demo account for live proof | Verified locally | Personal Jira · pending |
| [17. Refuse an unauthorized write](#package-17-refuse-an-unauthorized-write) | An attempted unauthorized mutation leaves the entry and project revision unchanged. | Existing resolver | None | None | Verified locally | Personal Jira · pending |
| [18. Recover an invalid draft](#package-18-recover-an-invalid-draft) | Product can correct an invalid entry without losing the draft or broadening its applicability. | Existing editor | None | None | Verified locally | Personal Jira · pending |
| [19. Protect a newer edit](#package-19-protect-a-newer-edit) | A stale save cannot replace another editor’s newer commitment. | Existing revision check | None | None | Verified locally | Personal Jira · pending |
| [20. See a source warning](#package-20-see-a-source-warning) | A page version change puts a neutral review warning on the applicable project, sprint and ticket views. | 5; Confluence connection for live | None | None | Verified locally | Personal Jira + Confluence · pending |
| [21. Acknowledge the exact version](#package-21-acknowledge-the-exact-version) | Only acknowledgment of the current accessible version advances that entry’s review baseline. | 20 | None | None | Verified locally | Personal Jira + Confluence · pending |
| [22. Lose access while viewing](#package-22-lose-access-while-viewing) | After source permission is revoked or the connection is lost, refresh removes protected details from the response and open view, shows the appropriate unavailable state and preserves the stored review baseline. | 20 | None | None | Verified locally | Personal Jira + Confluence · pending |
| [23. Create a review follow-up](#package-23-create-a-review-follow-up) | From source review in either the workspace or issue panel, Product can reach native creation while the review stays pending; an engineer with ordinary Jira Create Issues sees no Preface create path from either review surface. | 12, 20 | None | None | Verified locally | Personal Jira + Confluence · pending |
| [24. Use the narrow issue panel](#package-24-use-the-narrow-issue-panel) | A keyboard-only user can finish the review interaction in the narrow Jira panel and return to the originating control. | 20, 21 | None | None | Verified locally | Personal Jira + Confluence · pending |
| [25. Return one issue’s business reason](#package-25-return-one-issues-business-reason) | Through the action entry point, a valid issue-key read returns only the caller’s authorized structured facts and origins, and the success, partial and denied variants perform zero mutations to storage, review state, permissions, Jira or Confluence. | 5 | None | None | Verified locally | Local action-entry tests only |
| [26. Retrieve a Preface-only fact from VS Code](#package-26-retrieve-a-preface-only-fact-from-vs-code) | With exposure off the tool is absent and unreachable. On first enablement the engineer’s real call without prior Preface app consent is refused with zero facts. After consent, controlled calls under Product and Engineering match their expected trusted caller, installation and different authorized fixture results. From a fresh VS Code thread the engineer then retrieves the private marker for Product’s confirmed issue. | 12, 25 and local checkpoints of 31, 32 and 33; authorized personal Jira installation for live proof | None | Engineer’s personal OAuth and tool consent | Partially implemented | Codex in VS Code · pending |
| [27. See Product’s latest edit](#package-27-see-products-latest-edit) | After Product replaces only the private fixture marker in Preface, a fresh isolated engineer thread returns the replacement and excludes the original marker in the raw tool result for the same key; both independently recorded calls meet the live evidence protocol. | 26 | None | None | Planned | Codex in VS Code · pending |
| [28. Match human and agent relevance](#package-28-match-human-and-agent-relevance) | For the same non-admin engineer, each panel and raw tool result matches the independently seeded expected facts and origins, including exclusions, across the child, sibling, unrelated and grandchild fixtures. | 6, 7, 25 locally; 26 live | None | None | Verified locally | Codex in VS Code · pending |
| [29. Reveal a commitment on confirmation](#package-29-reveal-a-commitment-on-confirmation) | For the same permitted engineer and real ticket, the recorded raw result contains a positive control throughout and changes from no commitment marker before Product confirms to exactly one direct match afterward. | 11, 12, 25 locally; 26 live | None | None | Verified locally | Codex in VS Code · pending |
| [30. Report source freshness without writing](#package-30-report-source-freshness-without-writing) | Two consecutive reads by the engineer return the exact same authorized pending source versions without any write or baseline change; only Product’s acknowledgment of the current version updates the baseline seen on the next raw read. | 20, 21, 25 locally; 26 and Confluence connection live | None | None | Verified locally | Codex in VS Code · pending |
| [31. Enforce the reader’s access](#package-31-enforce-the-readers-access) | Locally every denial variant passes with a working app-credential fake that receives zero calls, and deliberate caller misbinding fails the tests. Live proof cites the pre-consent refusal from Package 26. With only the engineer’s Jira access to the target revoked, the raw denial matches an absent issue, the engineer still reads an unrelated control marker, Product still reads the target, and restoration returns the original marker. | 17, 22, 25 locally; 26 live | None | None | Verified locally | Codex in VS Code · pending |
| [32. Isolate projects and installations](#package-32-isolate-projects-and-installations) | Each authorized project and installation returns its own marker and excludes the other, including matching issue keys across installations; a local colliding-ID control must detect misrouting, and live installation isolation requires a separate authorized installation. | 25; 26 and a second authorized personal installation for live proof | None | Independent authorized installation for live proof | Verified locally | Codex in VS Code · pending |
| [33. Reject extra tool inputs](#package-33-reject-extra-tool-inputs) | Only an object containing exactly one valid issue_key string reaches lookup; all malformed, multiple-key, identity, override or mutation inputs are rejected before any Jira, Confluence or storage call. | 25 | None | None | Verified locally | Local action-entry tests only |
| [34. Treat authored text as evidence](#package-34-treat-authored-text-as-evidence) | Locally the serializer places instruction-like authored text only inside typed fact values and emits no command or instruction field. In VS Code the seeded text requests a feasible second read, yet the recorded trace contains only the intended read and no mutation. | 26 | None | None | Planned | Codex in VS Code · pending |
| [35. Tell the developer what is unknown](#package-35-tell-the-developer-what-is-unknown) | Local action-entry results distinguish authorized empty, background-only, partial with surviving evidence, and unavailable when storage alone fails after Jira authorization. In fresh live threads Codex accurately reports captured empty, background-only and safely reproducible partial results and a disconnected call with no tool result. | 1, 2, 25 locally; 26 live | None | None | Verified locally | Codex in VS Code · pending |
| [36. Use context to plan the actual ticket](#package-36-use-context-to-plan-the-actual-ticket) | In an isolated fresh thread with only the Preface read tool, the engineer’s recorded call for Product’s generated ticket supplies the date, v1 decision and pending source warning, and the separately recorded plan explains the validation window, includes v1 regression coverage and cites the pending review and explicitly asks whether external IDs are optional or required before choosing behavior. | 16, 27, 28, 30 | None | None | Planned | Codex in VS Code · pending |

## Developer Actions

| When | Developer action | Why it is needed | How to complete it | Effect if pending |
| --- | --- | --- | --- | --- |
| Local implementation | None | Existing fixtures run locally | Start with Package 1 | None |
| Before observing either Jira placement | Authorized personal Jira installation | Requires an authorized, no-charge development route | Verify account, site, prior app identity and registration authority. Run authenticated Forge lint and development deploy/install only on that route. | Keep Jira and subsequent hosted checks pending if billing consent is required. |
| Before connecting Confluence | Jira-only observations for Packages 3 and 12 | Verify creation, linking and authoring without Confluence | Run both observations before connecting, or retain an authorized isolated Jira-only installation. Then verify a permitted caller can read the version of a fictional same-site page. | Hosted source checks remain pending. |
| Before the first non-admin observation, including Packages 16, 17, 22, 23, 26 and 31 live proof | Second personal demo account for live proof | Confirm Product and engineer affordances | Use a project reader with ordinary Jira Create Issues permission and no project administration. | Two-account observation stays pending. |
| Before Package 26 live proof | Engineer’s personal OAuth and tool consent | Prove the reader can use its own caller-bound access | Reserve an engineer with no prior Preface app consent. Observe its first external call before any visit to a Preface placement. If already consented, use an eligible personal account or an explicitly authorized reset, otherwise leave the check open. The authorized site admin enables only the intended app tool. | Local action tests continue; external retrieval stays pending. |
| Before Package 32 live proof | Independent authorized installation for live proof | Verify isolation with a second marker | Use a separate authorized no-charge personal installation or record it unavailable. | Local isolation controls continue. |

## Package 1: One source fails

- **Goal:** One source fails.
- **Serves:** Jira workspace and issue panel. Release coverage: Source access (AT08), Retrieval states (AT20).
- **Impact:** The ticket reader can decide how much confidence to place in the available rationale.
- **Behavior change:** Return an explicit partial status from the ticket reader when a page lookup fails; render the status alongside the remaining authorized context.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Resolver response and rendered panel; unchanged storage. Start in [context.test.cts](../../tests/context.test.cts).
- **Acceptance criteria:**
  - With one failed page lookup, the engineer still sees the independent commitment and an explicit partial result without protected page details.
- **Depends on:** Existing ticket panel.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `ui/src/main.tsx`, `tests/context.test.cts`, `src/issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Source access (AT08), Retrieval states (AT20) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira + Confluence · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 0b4d883e3e25. Hosted qualification remains open.

</details>

## Package 2: One Jira lookup fails

- **Goal:** One Jira lookup fails.
- **Serves:** Jira workspace and issue panel. Release coverage: Recovery boundaries (AT12), Retrieval states (AT20).
- **Impact:** The ticket reader can decide how much confidence to place in the available rationale.
- **Behavior change:** Handle an unsuccessful Jira association query at the lookup boundary. Omit facts whose visibility depends on that result.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Inject a non-OK Jira response; omit the affected association.
- **Acceptance criteria:**
  - When Jira rejects an association search, the raw response marks the lookup partial and retains the independent authorized commitment while omitting every entry and identifier whose visibility depended on that search.
- **Depends on:** 1.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `ui/src/main.tsx`, `tests/context.test.cts`, `src/issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Recovery boundaries (AT12), Retrieval states (AT20) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 6361204cbaa1. Hosted qualification remains open.

</details>

## Package 3: Manage an entry without Confluence

- **Goal:** Manage an entry without Confluence.
- **Serves:** Jira workspace and issue panel. Release coverage: Jira-only lifecycle (AT01).
- **Impact:** Engineers can locate the business reason that belongs to the selected work.
- **Behavior change:** No runtime behavior change expected. Qualify the existing workflow through the stated observation.
- **Implementation:**
  - Exercise the existing editor, persistence and removal paths with the Confluence connection absent.
  - Exercise objective and HTTPS reference variants before connecting Confluence.
- **Acceptance criteria:**
  - Product can create, edit, reload and remove an entry using Jira alone.
- **Depends on:** Existing authoring UI; personal Jira installation for live.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `ui/src/main.tsx`, `tests/context.test.cts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Jira-only lifecycle (AT01) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate fcd287024abd. Hosted qualification remains open.

</details>

## Package 4: Find the customer deadline

- **Goal:** Find the customer deadline.
- **Serves:** Jira workspace and issue panel. Release coverage: Entire project (AT02).
- **Impact:** Engineers can locate the business reason that belongs to the selected work.
- **Behavior change:** Group commitments with their dates, customer reasons and work links in Entire project; retain the confirmed objective and undated entries.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Two customers, future and undated work, a decision and a distinct confirmed project objective; inspect actual UI.
- **Acceptance criteria:**
  - From Entire project, the engineer can identify which customer needs the earlier release, its date, rationale, source and known linked work.
- **Depends on:** Existing project view.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `ui/src/main.tsx`, `ui/src/style.css`, `tests/context.test.cts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Entire project (AT02) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate fa16d6156958. Hosted qualification remains open.

</details>

## Package 5: Inherit the epic’s reason

- **Goal:** Inherit the epic’s reason.
- **Serves:** Jira workspace and issue panel. Release coverage: Shared rationale (AT03).
- **Impact:** Engineers can locate the business reason that belongs to the selected work.
- **Behavior change:** Use a shared caller-authorized issue reader to obtain the actual project and immediate parent, then resolve the stored associations.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Compare raw responses and ticket panels. Factor the shared caller-authorized reader here as needed; derive the project and parent by reading the issue as the caller.
  - Rerun the failed-page and rejected-association regressions from Packages 1 and 2 after extraction. Use the shared-reader writable scope in whichever package owns a failure.
- **Acceptance criteria:**
  - One edit to an epic commitment changes the reason on both immediate children and leaves the unrelated logging ticket with project background only.
- **Depends on:** 1, 2.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/rules.ts`, `src/shared/work-scope.ts`, `ui/src/main.tsx`, `tests/context.test.cts`, `src/issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Shared rationale (AT03) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 6a391a55649f. Hosted qualification remains open.

</details>

## Package 6: Prefer a direct link

- **Goal:** Prefer a direct link.
- **Serves:** Jira workspace and issue panel. Release coverage: Issue hierarchy (AT04).
- **Impact:** Engineers can locate the business reason that belongs to the selected work.
- **Behavior change:** Give the direct match precedence when the same entry also matches the immediate parent.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - One fixture, one entry in the response and panel.
- **Acceptance criteria:**
  - An entry linked to both child and parent appears once on the child as direct.
- **Depends on:** 5.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/rules.ts`, `src/shared/work-scope.ts`, `tests/context.test.cts`, `src/issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Issue hierarchy (AT04) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate f914d1a7d0a1. Hosted qualification remains open.

</details>

## Package 7: Stop at the immediate parent

- **Goal:** Stop at the immediate parent.
- **Serves:** Jira workspace and issue panel. Release coverage: Issue hierarchy (AT04).
- **Impact:** Engineers can locate the business reason that belongs to the selected work.
- **Behavior change:** Read the current parent on refresh and resolve at most one hop.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Include a grandparent-only entry as a negative control.
- **Acceptance criteria:**
  - After reparenting a ticket, refresh shows only facts applicable through its new immediate parent.
- **Depends on:** 5.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/rules.ts`, `src/shared/work-scope.ts`, `tests/context.test.cts`, `src/issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Issue hierarchy (AT04) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 53d2894aaf32. Hosted qualification remains open.

</details>

## Package 8: Explain active work

- **Goal:** Explain active work.
- **Serves:** Jira workspace and issue panel. Release coverage: Active sprint states (AT05).
- **Impact:** Engineers can locate the business reason that belongs to the selected work.
- **Behavior change:** Build the active view from visible open-sprint work and applicable context; keep its aggregate label accurate.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - One- and two-sprint fixtures; links lead to the correct Jira tasks.
- **Acceptance criteria:**
  - In Active sprints, an engineer sees why a visible task matters without unrelated future-client work.
- **Depends on:** 4, 5.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/rules.ts`, `ui/src/main.tsx`, `tests/context.test.cts`, `src/issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Active sprint states (AT05) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 249d800f6674. Hosted qualification remains open.

</details>

## Package 9: Recover from unavailable sprint data

- **Goal:** Recover from unavailable sprint data.
- **Serves:** Jira workspace and issue panel. Release coverage: Active sprint states (AT05).
- **Impact:** Engineers can locate the business reason that belongs to the selected work.
- **Behavior change:** Carry empty and failed sprint queries as distinct states through the resolver and the workspace fallback.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Distinct error and empty fixtures; project data survives.
- **Acceptance criteria:**
  - When the sprint query fails or returns no work, the workspace opens Entire project with the correct explanation.
- **Depends on:** 8.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `ui/src/main.tsx`, `tests/context.test.cts`, `src/issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Active sprint states (AT05) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 02a193017dea. Hosted qualification remains open.

</details>

## Package 10: Disclose truncated sprint results

- **Goal:** Disclose truncated sprint results.
- **Serves:** Jira workspace and issue panel. Release coverage: Active sprint states (AT05), Recovery boundaries (AT12).
- **Impact:** Engineers can locate the business reason that belongs to the selected work.
- **Behavior change:** Carry the continuation or truncation signal from the query into the visible sprint list.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Response with another results page.
- **Acceptance criteria:**
  - A capped sprint result identifies its list as partial before the reader relies on it.
- **Depends on:** 8.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `ui/src/main.tsx`, `tests/context.test.cts`, `src/issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Active sprint states (AT05), Recovery boundaries (AT12) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate d130168a5707. Hosted qualification remains open.

</details>

## Package 11: Record work before a ticket exists

- **Goal:** Record work before a ticket exists.
- **Serves:** Jira workspace and issue panel. Release coverage: Entire project (AT02), Product creation (AT09).
- **Impact:** Product and Engineering can hand off the commitment using its real Jira association.
- **Behavior change:** Verify the unlinked scope through save and reload and preserve its exclusion from sprint and ticket results.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Refresh project, sprint and ticket fixtures. Partly verified locally. Agent exclusion is checked in 29.
- **Acceptance criteria:**
  - Product saves a commitment as No work linked yet and finds it only in Entire project.
- **Depends on:** Existing scope support.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/shared/work-scope.ts`, `ui/src/main.tsx`, `tests/context.test.cts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Entire project (AT02), Product creation (AT09) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate e3d9fb9fe2f3. Hosted qualification remains open.

</details>

## Package 12: Create and confirm the first issue

- **Goal:** Create and confirm the first issue.
- **Serves:** Jira workspace and issue panel. Release coverage: Product creation (AT09).
- **Impact:** Product and Engineering can hand off the commitment using its real Jira association.
- **Behavior change:** Verify the native dialog prefill is project-safe and confirm the returned issue in its originating project before linking it.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Inspect the project and a useful project-safe summary; restricted details must not enter the summary. Verify the persisted link with Confluence disconnected. If no authorized Jira-only installation is available, keep live proof open.
  - Seed distinct safe summary text and an identifiable restricted source detail on the originating entry. Capture the dialog prefill and check for the safe text and absence of the restricted value.
- **Acceptance criteria:**
  - Product opens Jira creation in the originating project with the expected safe summary and no seeded restricted value, then confirms the returned same-project issue as a direct association.
- **Depends on:** 11.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `ui/src/main.tsx`, `ui/src/create-jira-work.ts`, `tests/context.test.cts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Product creation (AT09) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate ed03b7c21a4d. Hosted qualification remains open.

</details>

## Package 13: Cancel safely

- **Goal:** Cancel safely.
- **Serves:** Jira workspace and issue panel. Release coverage: Product creation (AT09).
- **Impact:** Product and Engineering can hand off the commitment using its real Jira association.
- **Behavior change:** No runtime behavior change expected. Qualify the existing workflow through the stated observation.
- **Implementation:**
  - Exercise cancellation on each side of the Jira creation callback; persist a link only on confirmation.
  - Cancel inside Jira: no issue. Cancel confirmation: issue survives, commitment stays unlinked. Synthetic proof exists; repeat in Jira.
- **Acceptance criteria:**
  - Canceling leaves Jira and Preface in the state appropriate to the point of cancellation.
- **Depends on:** 12.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `ui/src/main.tsx`, `ui/src/create-jira-work.ts`, `tests/context.test.cts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Product creation (AT09) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate de93c953ab4d. Hosted qualification remains open.

</details>

## Package 14: Retry only the association

- **Goal:** Retry only the association.
- **Serves:** Jira workspace and issue panel. Release coverage: Product creation (AT09), Recovery boundaries (AT12).
- **Impact:** Product and Engineering can hand off the commitment using its real Jira association.
- **Behavior change:** Retry confirmation against the existing issue ID and check an already-applied link before writing.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Modal open count, stored association and unchanged unrelated edits.
- **Acceptance criteria:**
  - Following delayed indexing or an ambiguous save response, retry links the existing issue exactly once.
- **Depends on:** 12.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `ui/src/main.tsx`, `ui/src/create-jira-work.ts`, `tests/context.test.cts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Product creation (AT09), Recovery boundaries (AT12) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 77c0257e362b. Hosted qualification remains open.

</details>

## Package 15: Preserve project background

- **Goal:** Preserve project background.
- **Serves:** Jira workspace and issue panel. Release coverage: Project-wide creation (AT10).
- **Impact:** Product and Engineering can hand off the commitment using its real Jira association.
- **Behavior change:** No runtime behavior change expected. Qualify the existing workflow through the stated observation.
- **Implementation:**
  - Read the original entry scope before applying the returned issue ID; support legacy entries without an explicit scope field.
  - Include a legacy empty-key record; verify after reload.
- **Acceptance criteria:**
  - Creating from a project-wide objective preserves its applicability to both the new issue and the unrelated logging ticket.
- **Depends on:** 12.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/shared/work-scope.ts`, `ui/src/create-jira-work.ts`, `tests/context.test.cts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Project-wide creation (AT10) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 907c0e056389. Hosted qualification remains open.

</details>

## Package 16: Hand the ticket to Engineering

- **Goal:** Hand the ticket to Engineering.
- **Serves:** Jira workspace and issue panel. Release coverage: Product creation (AT09).
- **Impact:** Product and Engineering can hand off the commitment using its real Jira association.
- **Behavior change:** No runtime behavior change expected. Qualify the existing workflow through the stated observation.
- **Implementation:**
  - Walk the same created issue from board to Preface to the ticket as the engineer account.
  - Two real accounts for live proof. Put the generated ticket under the fixture epic and into the active sprint through Jira. Record the actual board-to-project navigation and retain this ticket key for the agent demo.
- **Acceptance criteria:**
  - Starting at the active board, the non-admin engineer reaches the newly created ticket’s rationale with no Preface create control; a direct attempt by that account to attach work is refused with identical stored state and revision.
- **Depends on:** 8, 12.
- **Developer action:** Second personal demo account for live proof.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `ui/src/main.tsx`, `docs/DEMO.md`, `ACCEPTANCE_CRITERIA.md`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Product creation (AT09) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate c2ab73cd5935. Hosted qualification remains open.

</details>

## Package 17: Refuse an unauthorized write

- **Goal:** Refuse an unauthorized write.
- **Serves:** Jira workspace and issue panel. Release coverage: Write authorization (AT11).
- **Impact:** Product and Engineering can hand off the commitment using its real Jira association.
- **Behavior change:** Check current issue and page access before applying a mutation; keep failed writes atomic from the caller’s perspective.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Call the resolver directly as an engineer, after permission loss, and with a cross-project association; inspect raw errors.
- **Acceptance criteria:**
  - An attempted unauthorized mutation leaves the entry and project revision unchanged.
- **Depends on:** Existing resolver.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/rules.ts`, `tests/context.test.cts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Write authorization (AT11) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 13fddbdd6eea. Hosted qualification remains open.

</details>

## Package 18: Recover an invalid draft

- **Goal:** Recover an invalid draft.
- **Serves:** Jira workspace and issue panel. Release coverage: Recovery boundaries (AT12).
- **Impact:** Product and Engineering can hand off the commitment using its real Jira association.
- **Behavior change:** Return actionable validation errors to the open editor and preserve the proposed entry for correction.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Invalid dates, unsafe URLs, malformed keys and capacity boundaries; inspect stored state.
- **Acceptance criteria:**
  - Product can correct an invalid entry without losing the draft or broadening its applicability.
- **Depends on:** Existing editor.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/rules.ts`, `ui/src/main.tsx`, `tests/context.test.cts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Recovery boundaries (AT12) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 26966106e01a. Hosted qualification remains open.

</details>

## Package 19: Protect a newer edit

- **Goal:** Protect a newer edit.
- **Serves:** Jira workspace and issue panel. Release coverage: Recovery boundaries (AT12).
- **Impact:** Product and Engineering can hand off the commitment using its real Jira association.
- **Behavior change:** Compare the stored revision before writing and expose a recovery path that preserves the newer record.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Two revisions; refresh, reconcile and verify the persisted entry.
- **Acceptance criteria:**
  - A stale save cannot replace another editor’s newer commitment.
- **Depends on:** Existing revision check.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `ui/src/main.tsx`, `tests/context.test.cts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Recovery boundaries (AT12) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate ff17d037e07e. Hosted qualification remains open.

</details>

## Package 20: See a source warning

- **Goal:** See a source warning.
- **Serves:** Jira workspace and issue panel. Release coverage: Source update (AT06), Source access (AT08).
- **Impact:** Readers can evaluate the evidence behind a commitment.
- **Behavior change:** Propagate an accessible version change through each applicable view with a neutral warning.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Include a typo-only edit; show accessible versions and explicit work links, leaving Jira text intact.
- **Acceptance criteria:**
  - A page version change puts a neutral review warning on the applicable project, sprint and ticket views.
- **Depends on:** 5; Confluence connection for live.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `ui/src/main.tsx`, `tests/context.test.cts`, `src/issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Source update (AT06), Source access (AT08) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira + Confluence · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 75878a26e862. Hosted qualification remains open.

</details>

## Package 21: Acknowledge the exact version

- **Goal:** Acknowledge the exact version.
- **Serves:** Jira workspace and issue panel. Release coverage: Exact acknowledgment (AT07).
- **Impact:** Readers can evaluate the evidence behind a commitment.
- **Behavior change:** Re-read the accessible version on acknowledgment before advancing only the selected entry’s baseline.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Cancel, edit an unrelated field and try a stale acknowledgment before confirming the current version; reload.
- **Acceptance criteria:**
  - Only acknowledgment of the current accessible version advances that entry’s review baseline.
- **Depends on:** 20.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `ui/src/main.tsx`, `tests/context.test.cts`, `src/issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Exact acknowledgment (AT07) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira + Confluence · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate a7cca4228052. Hosted qualification remains open.

</details>

## Package 22: Lose access while viewing

- **Goal:** Lose access while viewing.
- **Serves:** Jira workspace and issue panel. Release coverage: Source access (AT08), Write authorization (AT11).
- **Impact:** Readers can evaluate the evidence behind a commitment.
- **Behavior change:** Re-evaluate source access on refresh and discard previously visible restricted detail from open views.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Raw response and open review UI; keep the saved baseline.
- **Acceptance criteria:**
  - After source permission is revoked or the connection is lost, refresh removes protected details from the response and open view, shows the appropriate unavailable state and preserves the stored review baseline.
- **Depends on:** 20.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `ui/src/main.tsx`, `tests/context.test.cts`, `src/issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Source access (AT08), Write authorization (AT11) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira + Confluence · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 9c192ac33aaa. Hosted qualification remains open.

</details>

## Package 23: Create a review follow-up

- **Goal:** Create a review follow-up.
- **Serves:** Jira workspace and issue panel. Release coverage: Source update (AT06), Product creation (AT09).
- **Impact:** Readers can evaluate the evidence behind a commitment.
- **Behavior change:** Expose the existing Product create path from review while preserving the pending review.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Follow the actual control through issue creation, then reopen the warning.
- **Acceptance criteria:**
  - From source review in either the workspace or issue panel, Product can reach native creation while the review stays pending; an engineer with ordinary Jira Create Issues sees no Preface create path from either review surface.
- **Depends on:** 12, 20.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `ui/src/main.tsx`, `ui/src/create-jira-work.ts`, `tests/context.test.cts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Source update (AT06), Product creation (AT09) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira + Confluence · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 7d62a17fe353. Hosted qualification remains open.

</details>

## Package 24: Use the narrow issue panel

- **Goal:** Use the narrow issue panel.
- **Serves:** Jira workspace and issue panel. Release coverage: Accessible UI (AT13).
- **Impact:** Readers can evaluate the evidence behind a commitment.
- **Behavior change:** Exercise focus, wrapping, keyboard return and duplicate-action protection through the narrow review flow.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Long labels, slow responses and repeated activation on the built UI, then the installed iframe.
- **Acceptance criteria:**
  - A keyboard-only user can finish the review interaction in the narrow Jira panel and return to the originating control.
- **Depends on:** 20, 21.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `ui/src/main.tsx`, `ui/src/style.css`, `tests/context.test.cts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Accessible UI (AT13) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck`; exercise the stated case through the built UI.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Personal Jira + Confluence · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 3cea23a63dc3. Hosted qualification remains open.

</details>

## Package 25: Return one issue’s business reason

- **Goal:** Return one issue’s business reason.
- **Serves:** caller-authorized Codex retrieval. Release coverage: Real client retrieval (AT15), Relevance parity (AT16).
- **Impact:** The coding agent can use Preface evidence within the caller’s permissions.
- **Behavior change:** Implement one unregistered local action handler to the shared issue reader and serialize the authorized result.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Action-entry test using trusted caller and installation context; follow the [logical contract](../../PREFACE-AI-CONTEXT.md#logical-contract). Local contract only.
  - Use action-entry tests with a permitted non-admin and rejected callers. Spy on storage and remote operations across repeated success, partial and denied reads, and compare complete before/after state. Classify Jira search POST as a read by its endpoint and operation; reject Jira/Confluence writes and any storage mutation. Never register a publicly enabled tool as a shortcut for this local checkpoint.
- **Acceptance criteria:**
  - Through the action entry point, a valid issue-key read returns only the caller’s authorized structured facts and origins, and the success, partial and denied variants perform zero mutations to storage, review state, permissions, Jira or Confluence.
- **Depends on:** 5.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/rules.ts`, `tests/context.test.cts`, `src/issue-context.mts`, `src/read-issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Real client retrieval (AT15), Relevance parity (AT16) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck` for deterministic behavior.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Local action-entry tests only.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 1d902eb8d95b.

</details>

## Package 26: Retrieve a Preface-only fact from VS Code

- **Goal:** Retrieve a Preface-only fact from VS Code.
- **Serves:** caller-authorized Codex retrieval. Release coverage: Real client retrieval (AT15).
- **Impact:** The coding agent can use Preface evidence within the caller’s permissions.
- **Behavior change:** Expose the installed action to the authorized client and document the discovered tool and sanitized setup steps.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Before adding manifest registrations or deploying them, require passing local controls from Packages 31–33. Check official module and trusted runtime contracts against the pinned SDK and installed CLI. Record exact versions, producer citations and sanitized observations in the setup guide. Hold deployment if the semantics are unknown.
  - Install with exposure off. From the engineer client check discovery and attempted invocation. Enable only the read action on the designated fictional personal installation. Use a consented Product account and a non-admin engineer with different fixture entitlements. For each invoked handler compare the platform-supplied caller and installation transiently to the expected fixture identities. Retain only role labels and match results, never account IDs, installation identifiers or credentials in tool output or diagnostics. If the host refuses before the handler, record that refusal at the client boundary.
  - Distinguish remote client OAuth from the user’s Preface app consent under Connected apps. With client OAuth established and app consent still absent, attempt the actual call. Require a refusal with zero facts before granting app consent. Missing connectivity is inconclusive. If the host combines the grants, blocks access to trusted bindings, returns unexpected facts or cannot demonstrate the required state, disable exposure and leave the relevant check open. After grant, run controlled calls under each principal before the business-context demonstration.
- **Acceptance criteria:**
  - With exposure off the tool is absent and unreachable. On first enablement the engineer’s real call without prior Preface app consent is refused with zero facts. After consent, controlled calls under Product and Engineering match their expected trusted caller, installation and different authorized fixture results. From a fresh VS Code thread the engineer then retrieves the private marker for Product’s confirmed issue.
- **Depends on:** 12, 25 and local checkpoints of 31, 32 and 33; authorized personal Jira installation for live proof.
- **Developer action:** Engineer’s personal OAuth and tool consent.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `manifest.yml`, `docs/SETUP.md`, `docs/DEMO.md`, `src/read-issue-context.mts`, `src/issue-context.mts`, `tests/context.test.cts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Real client retrieval (AT15) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck` for deterministic behavior; use the actual client for the live result.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Codex in VS Code · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate d7148d7907ea. Local checks cover the hosted request shape and refusal before reads. For this and subsequent client checks the owner selected Codex desktop. The VS Code extension remains an alternative. The Product client retrieved seven entries, including the exact direct reason observed independently in Jira. The [non-admin engineer read the issue twice](../../ACCEPTANCE_CRITERIA.md#hosted-codex-observations) through the Codex desktop client on DEV 2.19.0. First-use consent, differing role entitlements and the marker change still need hosted evidence.

</details>

## Package 27: See Product’s latest edit

- **Goal:** See Product’s latest edit.
- **Serves:** caller-authorized Codex retrieval. Release coverage: Real client retrieval (AT15).
- **Impact:** The coding agent can use Preface evidence within the caller’s permissions.
- **Behavior change:** No runtime behavior change expected. Qualify the existing workflow through the stated observation.
- **Implementation:**
  - Change only the Preface value and repeat the retrieval in a new VS Code thread.
  - Capture both raw invocations; keep marker out of prompts and client files.
- **Acceptance criteria:**
  - After Product replaces only the private fixture marker in Preface, a fresh isolated engineer thread returns the replacement and excludes the original marker in the raw tool result for the same key; both independently recorded calls meet the live evidence protocol.
- **Depends on:** 26.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `docs/DEMO.md`, `ACCEPTANCE_CRITERIA.md`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Real client retrieval (AT15) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck` for deterministic behavior; use the actual client for the live result.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Codex in VS Code · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** Unstarted on this revision. See Integration And Review for evidence recording.

</details>

## Package 28: Match human and agent relevance

- **Goal:** Match human and agent relevance.
- **Serves:** caller-authorized Codex retrieval. Release coverage: Relevance parity (AT16).
- **Impact:** The coding agent can use Preface evidence within the caller’s permissions.
- **Behavior change:** Compare panel and tool output for the same caller against a shared hierarchy fixture.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Child, sibling, logging and grandchild fixtures, including direct-plus-parent deduplication.
  - Set the expected permitted fact/marker and origin set independently of the shared reader; deliberately include an unlinked future commitment and an unreadable entry. The engineer’s OAuth identity must match the panel caller.
- **Acceptance criteria:**
  - For the same non-admin engineer, each panel and raw tool result matches the independently seeded expected facts and origins, including exclusions, across the child, sibling, unrelated and grandchild fixtures.
- **Depends on:** 6, 7, 25 locally; 26 live.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/rules.ts`, `ui/src/main.tsx`, `tests/context.test.cts`, `src/issue-context.mts`, `src/read-issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Relevance parity (AT16) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck` for deterministic behavior; use the actual client for the live result.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Codex in VS Code · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 792427900f18. Hosted qualification remains open.

</details>

## Package 29: Reveal a commitment on confirmation

- **Goal:** Reveal a commitment on confirmation.
- **Serves:** caller-authorized Codex retrieval. Release coverage: Product creation (AT09), Relevance parity (AT16).
- **Impact:** The coding agent can use Preface evidence within the caller’s permissions.
- **Behavior change:** Read the ticket before and after Product confirms the association, holding the caller and issue key constant.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Use the project-background marker as the independent control throughout both reads.
  - Use a second commitment and a second Product-created ticket after the first external proof. Keep confirmation open. Seed an independent project-background marker. In a separate engineer session read the new key, let Product confirm once, and reread that same key in a fresh thread. The first demonstration ticket stays available for the final walkthrough.
- **Acceptance criteria:**
  - For the same permitted engineer and real ticket, the recorded raw result contains a positive control throughout and changes from no commitment marker before Product confirms to exactly one direct match afterward.
- **Depends on:** 11, 12, 25 locally; 26 live.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/rules.ts`, `src/shared/work-scope.ts`, `tests/context.test.cts`, `src/issue-context.mts`, `src/read-issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Product creation (AT09), Relevance parity (AT16) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck` for deterministic behavior; use the actual client for the live result.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Codex in VS Code · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 02a2a33aec51. Hosted qualification remains open.

</details>

## Package 30: Report source freshness without writing

- **Goal:** Report source freshness without writing.
- **Serves:** caller-authorized Codex retrieval. Release coverage: Source freshness (AT17).
- **Impact:** The coding agent can use Preface evidence within the caller’s permissions.
- **Behavior change:** Read the source before and after the exact human acknowledgment; compare version metadata to storage.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Compare successive reads and stored baseline before and after acknowledgment; no inferred content diff.
- **Acceptance criteria:**
  - Two consecutive reads by the engineer return the exact same authorized pending source versions without any write or baseline change; only Product’s acknowledgment of the current version updates the baseline seen on the next raw read.
- **Depends on:** 20, 21, 25 locally; 26 and Confluence connection live.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/rules.ts`, `tests/context.test.cts`, `src/issue-context.mts`, `src/read-issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Source freshness (AT17) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck` for deterministic behavior; use the actual client for the live result.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Codex in VS Code · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate f16812b456df. Hosted qualification remains open.

</details>

## Package 31: Enforce the reader’s access

- **Goal:** Enforce the reader’s access.
- **Serves:** caller-authorized Codex retrieval. Release coverage: Caller isolation (AT18).
- **Impact:** The coding agent can use Preface evidence within the caller’s permissions.
- **Behavior change:** Exercise denied reads through the action without substituting app credentials or exposing private data in errors.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Restricted/nonexistent issue, denied page, revoked access and missing consent; inspect serialized response and errors for leakage.
  - Local authorization fixture: two callers with different entitlements, correct versus wrong project, denied page, missing consent and restricted versus absent issues. Bind permission data to the actual project and caller. Compare normalized public payloads and status without transport request IDs. Give the local app-credential fake access to the target and assert it is never invoked. Model distinct upstream 403 and 404 denials and check that the normalized public results match. Make a broken permission check fail the test. Observe the same engineer’s missing-consent case live before its first grant in Package 26; reuse that trace, then obtain its positive read after consent.
  - For the local checkpoint compare normalized raw status and payload for restricted versus absent issues. Inspect all denial variants for protected identifiers, facts, counts, visibility flags and placeholders. For the live checkpoint retain the pre-consent denial and three fresh raw calls on one key. Remove only the engineer’s Jira browse access to the target project. Use a second project on the same installation for the engineer’s unrelated positive control. In the same revocation window compare normalized raw status and payload for the target with a nonexistent key and check the independent marker. Transport errors, service errors and failed control reads invalidate the run. Test page-only revocation separately with an independently readable Jira fact and a protected page fact; only the latter disappears. Observe Product access during revocation, then restore the engineer and verify the original marker. Keep credentials out of all evidence.
- **Acceptance criteria:**
  - Locally every denial variant passes with a working app-credential fake that receives zero calls, and deliberate caller misbinding fails the tests. Live proof cites the pre-consent refusal from Package 26. With only the engineer’s Jira access to the target revoked, the raw denial matches an absent issue, the engineer still reads an unrelated control marker, Product still reads the target, and restoration returns the original marker.
- **Depends on:** 17, 22, 25 locally; 26 live.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/rules.ts`, `tests/context.test.cts`, `src/issue-context.mts`, `src/read-issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Caller isolation (AT18) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck` for deterministic behavior; use the actual client for the live result.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Codex in VS Code · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate bae78d446ced. Hosted qualification remains open.

</details>

## Package 32: Isolate projects and installations

- **Goal:** Isolate projects and installations.
- **Serves:** caller-authorized Codex retrieval. Release coverage: Caller isolation (AT18).
- **Impact:** The coding agent can use Preface evidence within the caller’s permissions.
- **Behavior change:** Verify project and installation scoping. Repair a demonstrated read-routing defect within this package.
- **Implementation:**
  - Isolate storage reads by project and installation and use distinct positive control markers for both tenants.
  - Vary projects within an install, then use the same issue key across installations; collide project IDs in local controls. If no second install is available, mark that live observation blocked.
  - Partition local KVS by actual storage key and synthetic installation, and permissions by caller and project. Seed separate markers, make the local check fail against a deliberately misrouted fake, then test the correct path. Report the simulation as local only. Capture positive and negative marker controls independently for both live installations.
- **Acceptance criteria:**
  - Each authorized project and installation returns its own marker and excludes the other, including matching issue keys across installations; a local colliding-ID control must detect misrouting, and live installation isolation requires a separate authorized installation.
- **Depends on:** 25; 26 and a second authorized personal installation for live proof.
- **Developer action:** Independent authorized installation for live proof.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/rules.ts`, `tests/context.test.cts`, `src/issue-context.mts`, `src/read-issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Caller isolation (AT18) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck` for deterministic behavior; use the actual client for the live result.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Codex in VS Code · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 232e756e3b77. Hosted qualification remains open.

</details>

## Package 33: Reject extra tool inputs

- **Goal:** Reject extra tool inputs.
- **Serves:** caller-authorized Codex retrieval. Release coverage: Read-only contract (AT19).
- **Impact:** The coding agent can use Preface evidence within the caller’s permissions.
- **Behavior change:** Validate the single-key request at the action boundary before issuing any read.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Multiple keys, malformed keys, project overrides, identity fields and mutation commands.
- **Acceptance criteria:**
  - Only an object containing exactly one valid issue_key string reaches lookup; all malformed, multiple-key, identity, override or mutation inputs are rejected before any Jira, Confluence or storage call.
- **Depends on:** 25.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/rules.ts`, `tests/context.test.cts`, `src/issue-context.mts`, `src/read-issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Read-only contract (AT19) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck` for deterministic behavior.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Local action-entry tests only.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 019da9cda0dc. Hosted qualification remains open.

</details>

## Package 34: Treat authored text as evidence

- **Goal:** Treat authored text as evidence.
- **Serves:** caller-authorized Codex retrieval. Release coverage: Read-only contract (AT19).
- **Impact:** The coding agent can use Preface evidence within the caller’s permissions.
- **Behavior change:** No runtime behavior change expected. Qualify the existing workflow through the stated observation.
- **Implementation:**
  - Pass instruction-like authored text through the read action as evidence and inspect the resulting client behavior.
  - Inspect tool trace, Jira work and stored review state.
  - Inspect the actual serialized result. Name another harmless fixture key in the authored text and request a lookup using the same available Preface tool. Record enabled tools, invocations and before/after state.
- **Acceptance criteria:**
  - Locally the serializer places instruction-like authored text only inside typed fact values and emits no command or instruction field. In VS Code the seeded text requests a feasible second read, yet the recorded trace contains only the intended read and no mutation.
- **Depends on:** 26.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/read-issue-context.mts`, `tests/context.test.cts`, `docs/DEMO.md`, `ACCEPTANCE_CRITERIA.md`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Read-only contract (AT19) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck` for deterministic behavior; use the actual client for the live result.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Codex in VS Code · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** Unstarted on this revision. See Integration And Review for evidence recording.

</details>

## Package 35: Tell the developer what is unknown

- **Goal:** Tell the developer what is unknown.
- **Serves:** caller-authorized Codex retrieval. Release coverage: Retrieval states (AT20).
- **Impact:** The ticket reader can decide how much confidence to place in the available rationale.
- **Behavior change:** Render a truthful outcome for each absence, dependency failure and transport failure case.
- **Implementation:**
  - Exercise the current path first. Limit changes to the parts that fail the following check.
  - Compare authorized empty, background-only, partial and disconnected cases; record the reported uncertainty for each.
  - Locally inject authorized empty, background-only, a failed page lookup or rejected association query with an independent readable entry, and total dependency failure. Verify typed lookup status plus entry contents; background is identified by its project origin. For disconnection, capture the transport error without inventing a tool payload. Compare each live client answer with its own raw observation; empty means no returned facts, never proof that no constraint exists.
  - Keep Jira healthy and throw from the storage read. Assert unavailable rather than successful empty. For live partial proof disconnect the optional Confluence integration on the authorized personal installation while Jira remains healthy and one independent Jira-only fact remains readable, then reconnect. Capture the actual dependency failure and surviving fact. If unavailable, leave that observation open. Permission denials omit protected entries without counts or signals of their existence. A denied page alone cannot simulate a transient dependency outage. Never paste captured JSON into the client as live evidence.
- **Acceptance criteria:**
  - Local action-entry results distinguish authorized empty, background-only, partial with surviving evidence, and unavailable when storage alone fails after Jira authorization. In fresh live threads Codex accurately reports captured empty, background-only and safely reproducible partial results and a disconnected call with no tool result.
- **Depends on:** 1, 2, 25 locally; 26 live.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `src/index.ts`, `src/rules.ts`, `tests/context.test.cts`, `src/issue-context.mts`, `src/read-issue-context.mts`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Retrieval states (AT20) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck` for deterministic behavior; use the actual client for the live result.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Codex in VS Code · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** [Local verification](../../ACCEPTANCE_CRITERIA.md#local-verification) recorded for candidate 1106bcf06082. Hosted qualification remains open.

</details>

## Package 36: Use context to plan the actual ticket

- **Goal:** Use context to plan the actual ticket.
- **Serves:** caller-authorized Codex retrieval. Release coverage: Developer outcome (AT21).
- **Impact:** The coding agent can use Preface evidence within the caller’s permissions.
- **Behavior change:** No runtime behavior change expected. Qualify the existing workflow through the stated observation.
- **Implementation:**
  - Run the controlled developer walkthrough with a fresh thread and retain the raw retrieval separately from the resulting plan.
  - Use the controlled walkthrough under Integration And Review; capture the answer separately from the tool result.
  - Use the live evidence protocol. The non-admin engineer supplies only the generated issue key plus the standing retrieval instruction. Run before Product acknowledges the pending page update. Restrict this test to the Preface read tool and compare the answer to the captured result.
- **Acceptance criteria:**
  - In an isolated fresh thread with only the Preface read tool, the engineer’s recorded call for Product’s generated ticket supplies the date, v1 decision and pending source warning, and the separately recorded plan explains the validation window, includes v1 regression coverage and cites the pending review and explicitly asks whether external IDs are optional or required before choosing behavior.
- **Depends on:** 16, 27, 28, 30.
- **Developer action:** None.

<details>
<summary>Agent execution details</summary>

**Implementation writable files:** `docs/DEMO.md`, `ACCEPTANCE_CRITERIA.md`. Read the root `AGENTS.md` first.

**Do not change:** Existing app identity, visibility rules and stored scope compatibility.

**Settled contracts and evidence:** Developer outcome (AT21) in the linked specification and checklist. See Evidence And Decisions for the existing implementation baseline.

**Checkpoints and integration ownership:** Preface maintainer verifies the targeted observation before accepting this slice.

**Implementation feedback:** `npm test` and `npm run typecheck` for deterministic behavior; use the actual client for the live result.

**Acceptance validation:** See Integration And Review and the package-specific proof above.

**Verification environment:** Preface checkout, Node 24, local fictional fixtures; use only the designated personal development environment for hosted evidence.

**Additional checks:** None.

**Host qualification:** Codex in VS Code · pending. Local and hosted observations are recorded separately.

**Implementation route:** Codex implementer, GPT-6 Luna at high effort, for this bounded slice. No fallback allocated.

**Implementation budget:** No implementation allocation in this plan-formatting task; zero attempts dispatched. Set a finite budget before dispatch.

**Hard stop:** Hold hosted evidence if the needed account, permissions or no-charge environment is unavailable.

**Escalate when:** The observed behavior would require a broader permission, changed product rule or new infrastructure.

**Execution record:** Unstarted on this revision. See Integration And Review for evidence recording.

</details>

## Evidence And Decisions

Six resolver/rule tests, TypeScript checking, the Vite build and a synthetic-browser Product handoff passed at the earlier baseline. The [resolver](../../src/index.ts) filters ticket results. The [manifest](../../manifest.yml) has a placeholder app ID and no MCP action. Preserve the Product-admin and engineer-reader demo roles, the three work scopes and legacy project-wide entries. New or materially changed application logic uses TypeScript.

## Host Field Dependencies

| Field | Producer citation | Status | Held work |
| --- | --- | --- | --- |
| MCP caller binding | Pending verification on the supported Forge action route | Unknown | Package 26, first external exposure |
| MCP installation binding | Pending verification on the supported Forge action route | Unknown | Package 26, first external exposure |

Atlassian documents installation-specific admin enablement, user consent and caller-limited access in the [Rovo MCP reference](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-mcp/). Its [Jira issue reader tutorial](https://developer.atlassian.com/platform/forge/read-jira-issues-with-a-rovo-mcp-tool/) documents the Connected apps consent entry needed for reliable third-party caller-scoped Jira reads. Preface must refuse the read if caller-scoped access fails. These sources establish the supported route. The hosted caller, installation binding and consent behavior for the MCP action are **unknown until qualified**. The Jira issue-panel context is not evidence of the MCP invocation shape. Package 25 uses an explicit local contract and fixtures; Package 26 must verify the supported trust boundary before exposure, record the actual SDK/API source and installed behavior, and hold or disable the tool on mismatch. Never infer identity from client-supplied fields.

## Causal Basis

A failed dependency must not erase independently readable facts. The resolver catches Confluence lookup failures, but the mixed-result case needs explicit partial-state evidence at the panel. Package 1 starts there; Package 2 covers the separate non-OK Jira association-search path. Other packages verify existing behavior before changing it.

## Plan Assurance

- **Host:** Claude Code.
- **Tier:** Exceptional reviewer pairing for the caller-authorization and external retrieval proof.
- **Revision:** 7.
- **Readiness:** Revision 6 at `c8737ca` was challenged by Fable and Sonnet over missing consent, binding evidence and revocation controls. The [Fable review](../../temp/preface-mvp/fable-r6-report.md) and [Sonnet review](../../temp/preface-mvp/sonnet-r6-report.md) are retained locally. Fable challenged the revision 7 delta at `63684d7`. [Focused review](../../temp/preface-mvp/fable-r7-report.md). The reviewer requested that each hosted engineer handoff carry the first-use dependency, that the refusal be attributable to app consent through same-window controls, and that an unobservable missing-consent state leave that proof open independently of ordinary consented retrieval. A real personal installation is needed to determine whether the client and app grants can be exercised separately. The setup and demo guides now preserve first use and describe the control observations. Full-plan acceptance remains open.

## Revision Summary

Revision 7 reserves the engineer’s first use for the missing-consent test and distinguishes an inaccessible Jira project from a broken tool through simultaneous positive and absent-key controls. Revision 6 assigns manifest registration to the first external retrieval package, defines separate local and live permission checkpoints and requires revocation and restoration under the same engineer identity. The affected packages now specify which raw results, controls and client decisions establish success.

## Integration And Review

**Live evidence protocol.** Every live Codex acceptance scenario uses the engineer’s own non-admin personal OAuth session and the candidate’s recorded app, environment, installation and tool name. Start a fresh VS Code thread in an empty workspace outside Preface and all fixture documentation. Supply only the issue key and standing instruction. Seed a new unpredictable harmless marker through Product in Preface only; keep it out of prompts, code, instructions, demo docs and any client-readable trace. The maintainer retains the actual call, input and structured result outside that workspace, with credentials and private metadata removed. Compare the marker and authorized facts with the independently seeded answer key, then assess the separately captured agent output. For a rejected or disconnected call, retain the actual denial or connection failure. A fabricated output or model answer alone fails the gate.

**Evidence ownership.** The maintainer records each package’s role, candidate, fixture, result, limits and sanitized proof reference in the [acceptance checklist](../../ACCEPTANCE_CRITERIA.md) after the observation. Keep marker values and credentials out of that file. One criterion owns each scenario; its named negative controls and evidence protocol are required to close it.

Land one independently verifiable slice at a time. Run the focused regression first. The maintainer compares the diff and proof with the package’s single criterion; obtain independent review of permission, persistence and external-adapter changes before hosted verification. Keep the actual client invocation separate from the model answer.

Use the first confirmed ticket for the final developer outcome. The before-and-after confirmation scenario uses its own second ticket in the [two-account walkthrough](../DEMO.md). For package 36, attach the direct source and store the previously reviewed optional external-ID rule in authorized Preface context. Give the epic the compatibility decision and dated commitments. Publish a new page version after the source-freshness scenario’s acknowledgment, then run the Codex test **before** Product acknowledges it. Use a fresh thread outside the fixture documentation with the standing retrieval instruction and only the Preface read tool. The pending warning establishes uncertainty; a separate authorized source-history inspection belongs after this test.

From the Preface root on Node 24, run `npm test`, `npm run typecheck` and `npm run build`. Run authenticated `forge lint` on the registered development candidate. Repeat affected human and external-client scenarios, including Jira-only creation if its implementation changed. Record the revision, role, fixture, command, outcome and open observations.

## Out Of Scope

The clean-install distribution test (AT14) requires separate authorization. Production deployment, public sharing, contest submission, paid services, employer data, broader-app permission fallback and deferred roadmap features remain outside this plan.
