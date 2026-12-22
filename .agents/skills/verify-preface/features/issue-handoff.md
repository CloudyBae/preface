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
- The same drive reloads the engineer panel and checks the rationale, the Direct label and the absence of issue creation or confirmation controls.
- Cancel the first Jira dialog. Create once on the second attempt and cancel confirmation. After reload the callback record contains one created issue, the commitment stays unlinked, and its revision stays the same.
- The retry case starts with an existing issue link. After a stale confirmation and a failed Jira lookup, check that the pending screen hides the previous title. Once Product sees the updated entry, simulate a delay reading the new issue. Retry the same issue while Jira search remains unavailable. Both links should be saved, and the project view should hide the unverified entry.
- Start with unlinked work and retry the issue that Jira returned. Try a write that fails before storage, then a successful write whose acknowledgement never arrives. Each journey should open Jira once, link its returned issue once and leave other edits intact. Check that the retry after a lost acknowledgement does not advance the revision.
- Create from a project-wide objective. Check that Product sees why the scope stays project-wide. A returned issue in another project must fail verification. Retry when Jira confirms the correct project. Reopen the engineer view for the new issue and the unrelated logging ticket. Both should still show the same project background. Repeat for a legacy objective with empty keys and no explicit scope.

## Gotchas

A browser installation failure can occur after doctor succeeds. Inspect browser.log. The fixtures supply Jira’s modal result and in-memory storage. The first case starts with an empty project and saves unlinked work through the form. The indexing delay case starts with an existing link.
