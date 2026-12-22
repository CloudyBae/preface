# Project, ticket and source review screens

Read and maintain the same business reason across the project page and issue panel.

proof: observable
entry_point: Jira project > Preface and Jira issue > Business context

## Sub-features

- Switch sprint and project scope, edit entries and inspect source updates. source: ui/src/main.tsx#App
- Create, edit, reload and remove objectives and HTTPS references with Confluence unavailable. source: ui/src/main.tsx#App
- Compare the confirmed project objective, dated commitments and unscheduled plans. source: ui/src/main.tsx#App
- Check the updated epic reason on two children. Distinguish project background from a ticket-specific reason. source: ui/src/main.tsx#App
- Open a child whose commitment also links to its epic. Check for one copy marked Direct. source: ui/src/main.tsx#App
- Move a ticket to a different parent. Refresh the open panel and check that neither the previous parent nor the shared grandparent contributes a reason. source: ui/src/main.tsx#App
- Disclose partial sprint coverage and the 50-issue limit before the first task. source: ui/src/main.tsx#App
- Fall back to Entire project when the sprint is empty or unavailable, including after refresh. source: ui/src/main.tsx#App
- Read each active task’s direct and inherited reasons. Keep unrelated plans out of Active sprints. source: ui/src/main.tsx#App
- Compare the engineer’s raw result before and after Product confirms a new issue link. source: src/index.ts#execute
- Compare the issue panel with the read-only action for the same engineer. source: ui/src/main.tsx#App
- Follow work and evidence links. source: ui/src/links.tsx#Ticket
- Inspect accessible source metadata and its review status. source: ui/src/main.tsx#Source
- Review a newer page version on relevant project, sprint and issue views. source: ui/src/main.tsx#App
- Create a Jira follow-up as Product and leave the page update pending. source: ui/src/source-review.tsx#SourceReview
- Navigate the narrow review by keyboard. source: ui/src/source-review.tsx#SourceReview
- Return to a warning during a slow refresh and keep focus on the next control if the user moves. source: ui/src/use-review-focus.ts#useReviewFocus
- Refresh an open review after losing access to the page. source: ui/src/source-review.tsx#SourceReview
- Recover safely when access changes before a save, removal or acknowledgment. source: ui/src/main.tsx#App
- Recheck permissions after a review conflict on either screen. source: ui/src/workspace-request.ts#loadWorkspace
- Refuse malformed workspaces and ambiguous save acknowledgments. source: ui/src/workspace-request.ts#workspaceRequest
- Recover from an interrupted change without repeating it. source: ui/src/workspace-request.ts#changeWorkspace
- Keep a rejected draft only while the caller retains project access and access to the original entry, if any. source: src/index.ts#recheckEditAccess
- Keep reading independent commitments when a source fails. source: ui/src/main.tsx#App

## How to get to it (user POV)

Open Preface, switch between Active sprints and Entire project, then open the issue panel as the engineer. Product can also use Add context, Edit and Review.

## Driving it with Preface verification

Preconditions: Installed browser and dependencies, with a passing doctor.

Run `.agents/skills/verify-preface/verify.mts drive browser`. Read the browser log for the specific interactions and assertions executed. For confirmation across roles also run `.agents/skills/verify-preface/verify.mts drive issue-handoff`.

Edit the epic commitment once. Both child panels should show the updated reason and parent key. Only the first should show the direct requirement. On unrelated work, check for the project background and an explanation that no ticket-specific reason is visible.

With Confluence unavailable, replace the HTTPS reference and reload Entire project. Check that only the new destination appears. After removal, reload and confirm that both the entry and its link are gone.

Compare the confirmed project objective with the linked sprint objective. Confirm that a customer outside the active sprint appears in Entire project. Open each customer’s source and Jira issue and check both destinations. Undated commitments should follow the dated work.

As Product, open a source review or edit form. Withdraw access to its source in the fixture and try to acknowledge, save or remove it. Check that the protected content disappears and that Retry checks access again. Restore access and confirm that the original entry and pending warning remain. An invalid proposed link or an ordinary edit conflict should still leave the draft available. Recheck links from the view that Product opened when a later edit detaches them. Check a retained Jira issue when access fails during save, even if a newly proposed key also fails. Restore access and use Retry to read the latest entry without writing. Repeat the failed link check with its numeric Jira ID. If Jira returns only the original key, propose an invalid ID. Preserve the draft only if Jira still confirms access to that key. Neither attempt may write. Drop a save, removal or acknowledgment response. Check that Retry reads the saved state without repeating the change.

Open a project review with an inherited sprint match. Remove that match from the caller’s sprint results, advance the page version and try to confirm the earlier version. Check that the old child disappears from both the review and the view reached with Back. Repeat with another Product edit before confirmation. Keep a readable child visible. If rechecking fails, only the safe recovery view should remain. In the issue panel, repeat each conflict after withdrawing access to the issue. Retry should only read. With access, check the latest version and visible keyboard focus in Review and after Back. In an open editor, remove the Forge caller before saving. The private draft should disappear without a write.

Replace an entry’s Jira link or Confluence page with one the user cannot read. While the replacement fails, withdraw access to the original entry. The draft should disappear and Retry should only read. Repeat with the original access unchanged. Check that the draft survives and that neither attempt changes storage.

Try adding a new entry. Revoke project access while Jira or Confluence checks a proposed association. Retry should read the latest state without saving. Simulate a failed lookup while Product retains access. Verify that Product can correct the draft and that no change was saved.

Propose a link that another visible entry already uses. Withdraw access to that issue or page and let the save fail. Cancel the draft. Delay the next read and check that the previously visible entry stays hidden. If the read fails, use Retry. Check for other readable entries and verify that no write was repeated.

After a refused acknowledgment, fail the next read with a bridge diagnostic containing the protected title. Confirm that the alert hides the diagnostic and Retry still reads without saving. Repeat with an error array containing the same title. Interrupt link confirmation, then try a malformed reply with a diagnostic in its body. Both should hide the details and let Product recover the existing link. Retry with a page that lacks source details or a review status. Check that the protected title stays hidden until a complete read succeeds. A normal resolver refusal should still explain the next step. Check that an invalid notice cannot reveal a protected title, a restricted row has neutral text and a reply mixing workspace fields with a save acknowledgment leaves the same issue pending.

Withdraw page access during issue lookup and on each side of a failed storage acknowledgment. Before refreshing, check that Product can still identify the Jira issue but cannot see the old rationale or confirm the link. Restore access, refresh and confirm. The saved link must appear exactly once.

Make the objective’s source unavailable. The project should explain that it cannot show a confirmed objective, keep independent commitments visible and restore the objective after recovery.

In the engineer panel, check that an outage shows a retry message alongside the independent reason. The unavailable source must reveal no protected title, rationale or link. While Jira checks the links, Product cannot open Edit or Review on the previous results. If the lookup fails, refresh after recovery and confirm that the linked reason returns and the warning clears.

As an engineer, check the selected scope with one open sprint. Refresh after the fixture adds a second sprint. Active sprints should stay selected. Compare a task with a direct commitment and an epic requirement to a sibling that shares only the requirement. Follow each task to its Jira destination. With a source unavailable, check that only affected tasks flag the problem and other reasons stay readable.

Compare a short page with a continuation token against an oversized response. The notice should precede the tasks and give the number displayed. Only the first 50 can appear. Check that the sprint count disappears in Entire project and returns with the sprint list.

Try a search with no visible sprint work, then a failed search. Confirm the explanation distinguishes the two and a future commitment stays visible. Restore the sprint and refresh. An explicit Entire project selection should persist until you choose Active sprints.

A sprint issue can remain visible when Jira cannot verify its links. Check that Preface explains the uncertainty without claiming the issue has no reason.

Start in Entire project and save an objective with the default scope. Check that the editor explains where unlinked context appears and that the ticket stays empty. Edit the objective, choose **Applies to → Entire project** and try an unsafe URL. Refresh the ticket. The rejected change must leave it empty. Correct only the URL, save and refresh the ticket again. The original objective and reason should now appear as project background.

Edit a linked commitment. Try an unsafe URL, a malformed issue key and a missing issue. Inspect the feedback, correct only the invalid fields and reload. Check that the same commitment retained its owner, date, status and reason with one corrected issue link. Follow the source from that issue and confirm its full destination. Verify that removal names the saved commitment.

Save a newer version of the same commitment after opening the editor. Submit the older draft. Check that the draft keeps both edits. Read the recovery message in the browser test output. It should explain how to keep a copy and that Cancel refreshes the workspace. Check that Cancel brings back the latest readable commitment. Refresh again, compare the entry, save a reconciled change and reload. This checks obsolete revisions. Simultaneous writes remain unverified.

Change only the accessible Confluence version. In Entire project, Active sprints and the child issue, check that the warning identifies the saved entry and both versions. The authored explanation must stay unchanged. Inspect explicitly linked work, distinguish the inherited child and close without acknowledging. Check that unrelated work has no warning for this entry.

Use two entries with the same page and different reviewed versions. Cancel a review, then change only the owner. Neither action should advance either baseline. Publish another version before acknowledging. Expect a stale review warning and no change. Reload the current version, acknowledge it and reopen both issues as an engineer. Only the chosen entry should show the new version as reviewed.

When Jira returns an active sprint after falling back to Entire project, refresh an open review. Keep it open if its entry still applies. If the sprint excludes that entry, switch back to Entire project and verify the warning appears without reopening the review.

After acknowledging a version, interrupt the next workspace read. Confirm the new baseline was saved and the failed read shows Retry without the previous source details.

Open the review from Entire project and from a ticket. Revoke page access or interrupt the page lookup, then refresh within the review. Check that the protected details disappear from the response and screen. Other reasons should remain visible. Restore access and refresh. The update should still need review, with the original baseline and no review open.

As Product, open a pending review from the project and issue panel. Create a follow-up in Jira, confirm its link and reopen the review. The prior links and pending versions should remain. Cancel the native dialog and check that nothing changes. An engineer with ordinary Jira creation permissions should have no Preface creation action in either review.

In a narrow issue panel, use Tab to reach the second pending source update. Open the review by keyboard and read the full wrapped title. Tab to the source and press Enter. Check the page destination. Check for horizontal scrolling and visible focus. Use two warnings with the same title and different reviewed versions. Press Back while a refresh is pending. Focus should move to the issue heading, then return to the original warning when ready. Repeat and Tab to another control before the response. Focus should stay there. Repeat after losing access to the focused source. Focus should return to the issue heading when the source disappears, even if the original warning remains. If the reload fails, expect focus on Retry. Press Enter to retry. After another failure, retry once more and check that focus returns to the issue.

As Product, refresh without leaving the open review. Check focus while waiting. Wait at that position and check focus again when the result arrives. Repeat and move to Back before the response. Check that focus stays on Back. Try acknowledging an obsolete version. Check visible focus during the request and after rejection, then use Back to return to the same warning. Repeat activation while the acknowledgment is pending. Check for one submission and a usable focus position afterward.

For the same non-admin engineer, compare the child, sibling, unrelated issue and grandchild in the panel and [issue action](agent-context.md). Check both results against the seeded facts. A commitment linked to both child and parent should appear once as direct on that child. Neither channel should reveal unreadable or unlinked work.

Leave Product’s new issue link unconfirmed. As the engineer, read the new key and check that only the independent project background appears. Confirm once in Product’s workspace. Read the same key again and check that the commitment now appears once as direct, alongside the same project background.

## Gotchas

Personal-site navigation, native link destinations, installed permissions and the complete interaction-quality checks require the [hosted procedure](live-forge.md).
