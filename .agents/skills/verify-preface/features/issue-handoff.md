# Confirm a new issue link

Product creates an issue from a commitment and confirms its link. An engineer sees the commitment's business reason when reopening the issue context.

proof: observable
entry_point: Entire project > Create Jira issue

## Sub-features

- Save a commitment with No work linked yet and find it only in Entire project after reload. source: ui/src/main.tsx#App
- Open the Jira create dialog in the originating project with a safe summary. source: ui/src/create-jira-work.ts#createJiraWork
- Cancel in Jira, then cancel the association after a successful creation. source: ui/src/main.tsx#App
- Confirm the returned issue and read the linked rationale in the engineer panel. source: ui/src/main.tsx#App
- Verify a new issue without narrowing a project-wide objective. source: src/shared/work-scope.ts#workScopeOf

## How to get to it (user POV)

In Entire project, add Audit export validation as a commitment with No work linked yet. Reload and verify its type, scope and reason. Confirm that neither Active sprints nor the engineer’s ticket includes it. Return to Entire project and choose Create Jira issue. Open the engineer issue panel before confirmation, then confirm the link as Product and reload the engineer panel.

## Driving it with agent-browser

Preconditions: The verifier doctor succeeds and the test browser is installed.

- Run `.agents/skills/verify-preface/verify.mts drive` to perform the complete sequence. Before confirmation, the engineer cannot see the commitment. Product sees DEMO-2 after confirmation.
- The drive checks the project, summary and excluded details at the simulated Jira bridge before confirming the returned issue. For unlinked work without a page, the summary includes its title. An existing issue association or a Confluence page calls for a neutral summary. No rationale, page details, source URL or associated key should enter the dialog. Check that Product sees the returned issue before linking it.
- The engineer can create ordinary Jira issues and has no project administration rights. From Active sprints, the engineer follows the link to Product’s new ticket. The drive checks the issue’s direct reason, deadline and source after reload, checks that neither view offers issue creation and attempts a forbidden association. The stored project and its revision must stay unchanged.
- The bridge simulates cancellation with an empty callback, then returns one issue ID on the next attempt. The drive checks that Preface identifies the returned issue. It cancels confirmation and reloads. The commitment stays unlinked at the original revision, and the bridge records no further creation. Check the actual Jira issue in the [hosted walkthrough](live-forge.md).
- Read the visible notices captured under `Indexing delay`, `Save failure` and `Page-backed save failure` in the handoff suite logs. Each must tell Product that Jira already created the identified issue and only the link needs attention. A question or conditional statement about whether creation succeeded fails this check. The automated tests check the visible issue ID or key, the number of creations and the saved links.
- The retry case starts with an existing issue link. After a stale confirmation and a failed Jira lookup, check that the pending screen hides the previous title. The bridge then delays the issue lookup. Check that Product can confirm the same issue immediately, without refreshing, while Jira search remains unavailable. Both links should be saved, and the project view should hide the unverified entry.
- While access remains valid, retry the same issue directly after a failed write and after a lost acknowledgment. Expect one new write attempt in the first case and none in the second. Separately, after storage rejects a link, interrupt the Jira permission check or the Confluence page lookup. Product must be unable to confirm the link or see the previous commitment details during the outage. Restore access and confirm the original issue with one creation and one saved link.
- Disconnect while rechecking a pending link. The created issue must stay visible with Retry and Cancel. Preface must hide the entry title and prevent confirmation until it can check access again. Cancel should still allow a fresh workspace load.
- Lose the reply to a successful save and edit another commitment. Confirm the first link again. Check that the retry makes no storage write attempt and preserves the later edit and its revision.
- In both project objective journeys, read `Initial scope` and `Scope after refusal`. Confirm Product can tell Jira created issue 23 (DEMO-2) and the objective will continue to apply across the project. A missing notice, a reference to past scope alone or a claim that the objective now applies only to the new issue fails this observation.
- The drive checks the visible issue ID or key. Each ticket has its own direct reason so that reopening the wrong panel fails the check. The simulated lookup first returns an issue outside the project. Preface must refuse it without changing storage. On retry the same ID resolves in the right project. The engineer must see the same project background on that issue and an unrelated one after reload.

## Gotchas

A browser installation failure can occur after doctor succeeds. Inspect browser.log. The fixtures grant both roles native Jira creation and simulate the dialog for either role. Only Product has project administration. The fixtures supply the active sprint and in-memory storage. The real board route and account permissions require the [hosted check](live-forge.md). The first case starts with one active Jira issue and no Preface entries. Product saves an unlinked commitment through the form. The indexing delay case starts with an existing link.
