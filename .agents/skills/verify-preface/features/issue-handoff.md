# Confirm a new issue link

Product creates an issue from a commitment and confirms its link. An engineer sees the commitment's business reason when reopening the issue context.

proof: observable
entry_point: Entire project > Create Jira issue

## Sub-features

- Request the Jira create modal from the commitment. source: ui/src/create-jira-work.ts#createJiraWork
- Confirm the returned issue and read the linked rationale in the engineer panel. source: ui/src/main.jsx#App

## How to get to it (user POV)

Open Entire project, find Audit export validation and choose Create Jira issue. Open the engineer issue panel before confirmation, then confirm the link as Product and reload the engineer panel.

## Driving it with agent-browser

Preconditions: The verifier doctor succeeds and the test browser is installed.

- Run `.agents/skills/verify-preface/verify.mjs drive` to perform the complete sequence. Before confirmation the engineer sees “No context linked yet”. Product sees DEMO-2 after confirmation.
- The same drive reloads the engineer panel and checks the rationale, the Direct label and the absence of issue creation or confirmation controls.

## Gotchas

A browser installation failure can occur after doctor succeeds. Inspect browser.log. The fixture seeds an unlinked confirmed commitment and supplies the Jira modal result. Its link survives UI reload within the drive only.
