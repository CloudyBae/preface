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
- Compare the engineer’s raw result before and after Product confirms a new issue link. source: src/index.ts#execute
- Compare the issue panel with the read-only action for the same engineer. source: ui/src/main.tsx#App
- Follow work and evidence links. source: ui/src/main.tsx#Ticket
- Inspect accessible source metadata. source: ui/src/main.tsx#Source
- Keep reading independent commitments when a source fails. source: ui/src/main.tsx#App

## How to get to it (user POV)

Open Preface, switch between Active sprints and Entire project, then open the issue panel as the engineer. Product can also use Add context, Edit and Review.

## Driving it with Preface verification

Preconditions: Installed browser and dependencies, with a passing doctor.

Run `.agents/skills/verify-preface/verify.mts drive browser`. Read the browser log for the specific interactions and assertions executed. For confirmation across roles also run `.agents/skills/verify-preface/verify.mts drive issue-handoff`.

Edit the epic commitment once. Both child panels should show the updated reason and parent key. Only the first should show the direct requirement. On unrelated work, check for the project background and an explanation that no ticket-specific reason is visible.

With Confluence unavailable, replace the HTTPS reference and reload Entire project. Check that only the new destination appears. After removal, reload and confirm that both the entry and its link are gone.

Compare the confirmed project objective with the linked sprint objective. Confirm that a customer outside the active sprint appears in Entire project. Open each customer’s source and Jira issue and check both destinations. Undated commitments should follow the dated work.

Make the objective’s source unavailable. The project should explain that it cannot show a confirmed objective, keep independent commitments visible and restore the objective after recovery.

In the engineer panel, check that an outage shows a retry message alongside the independent reason. The unavailable source must reveal no protected title, rationale or link. While Jira checks the links, Product cannot open Edit or Review on the previous results. If the lookup fails, refresh after recovery and confirm that the linked reason returns and the warning clears.

A sprint issue can remain visible when Jira cannot verify its links. Check that Preface explains the uncertainty without claiming the issue has no reason.

For the same non-admin engineer, compare the child, sibling, unrelated issue and grandchild in the panel and [issue action](agent-context.md). Check both results against the seeded facts. A commitment linked to both child and parent should appear once as direct on that child. Neither channel should reveal unreadable or unlinked work.

Leave Product’s new issue link unconfirmed. As the engineer, read the new key and check that only the independent project background appears. Confirm once in Product’s workspace. Read the same key again and check that the commitment now appears once as direct, alongside the same project background.

## Gotchas

Personal-site navigation, native link destinations, installed permissions and the complete interaction-quality checks require the [hosted procedure](live-forge.md).
