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
- Read each active task’s direct and inherited reasons. Keep unrelated plans out of Active sprints. source: ui/src/main.tsx#App
- Follow work and evidence links. source: ui/src/main.tsx#Ticket
- Inspect accessible source metadata and its review status. source: ui/src/main.tsx#Source
- Review a newer page version on relevant project, sprint and issue views. source: ui/src/main.tsx#App
- Create a Jira follow-up as Product and leave the page update pending. source: ui/src/source-review.tsx#SourceReview
- Navigate the narrow review by keyboard and return to the trigger. source: ui/src/source-review.tsx#SourceReview
- Refresh an open review after losing access to the page. source: ui/src/source-review.tsx#SourceReview
- Keep reading independent commitments when a source fails. source: ui/src/main.tsx#App

## How to get to it (user POV)

Open Preface, switch between Active sprints and Entire project, then open the issue panel as the engineer. Product can also use Add context, Edit and Review.

## Driving it with Preface verification

Preconditions: Installed browser and dependencies, with a passing doctor.

Run `.agents/skills/verify-preface/verify.mts drive browser`. Read the browser log for the specific interactions and assertions executed. For confirmation across roles also run `.agents/skills/verify-preface/verify.mts drive issue-handoff`.

Edit the epic commitment once. In both child panels, look for the updated reason and the parent key. Open an unrelated ticket and confirm that the project background remains visible alongside the message explaining that no ticket-specific reason is linked.

With Confluence unavailable, replace the HTTPS reference and reload Entire project. Check that only the new destination appears. After removal, reload and confirm that both the entry and its link are gone.

In Entire project, compare the project objective with the linked sprint objective. Check each customer’s date, reason, evidence and Jira links together. Undated commitments should follow the dated work.

In the engineer panel, check that an outage shows a retry message alongside the independent reason. The unavailable source must reveal no protected title, rationale or link. While Jira checks the links, Product cannot open Edit or Review on the previous results. If the lookup fails, refresh after recovery and confirm that the linked reason returns and the warning clears.

Open Active sprints as an engineer. Check a task with a direct commitment and an epic requirement against a sibling that shares only the requirement. Follow each task to its Jira destination. With a relevant source unavailable, confirm the other reason stays readable and the task explains what it could not load.

A sprint issue can remain visible when Jira cannot verify its links. Check that Preface explains the uncertainty without claiming the issue has no reason.

Edit a linked commitment. Try an unsafe URL, a malformed issue key and a missing issue. Inspect the feedback, correct only the invalid fields and reload. Check the other proposed facts, the saved link and the removal confirmation against the intended commitment.

Save a newer version of the same commitment after opening the editor. Submit the older draft. Check the draft and recovery message before canceling. Refresh, compare the latest entry, save a reconciled change and reload. This checks obsolete revisions. Simultaneous writes remain unverified.

Change only the accessible Confluence version. In Entire project, Active sprints and the child issue, check that the warning identifies the saved entry and both versions. The authored explanation must stay unchanged. Inspect explicitly linked work, distinguish the inherited child and close without acknowledging. Check that unrelated work has no warning for this entry.

Use two entries with the same page and different reviewed versions. Cancel a review, then edit the explanation. Neither action should advance either baseline. Publish another version before acknowledging. Expect a stale review warning and no change. Reload the current version, acknowledge it and reopen both issues as an engineer. Only the chosen entry should show the new version as reviewed.

Open the review from Entire project and from a ticket. Revoke page access or interrupt the page lookup, then refresh within the review. Check that the protected details disappear from the response and screen. Other reasons should remain visible. Restore access and refresh. The update should still need review, with the original baseline and no review open.

As Product, open a pending review from the project and issue panel. Create a follow-up in Jira, confirm its link and reopen the review. The prior links and pending versions should remain. Cancel the native dialog and check that nothing changes. An engineer with ordinary Jira creation permissions should have no Preface creation action in either review.

In a narrow issue panel, use Tab to reach the second pending source update. Open the review by keyboard, read the long title and move through its controls. Check for horizontal scrolling and visible focus. Back should return to the same review trigger. As Product, repeat activation while the acknowledgment is pending. Check for one submission and a usable focus position afterward.

## Gotchas

Personal-site navigation, native link destinations, installed permissions and the complete interaction-quality checks require the [hosted procedure](live-forge.md).
