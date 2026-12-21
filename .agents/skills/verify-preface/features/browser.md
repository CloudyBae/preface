# Project, ticket and source review screens

Read and maintain the same business reason across the project page and issue panel.

proof: observable
entry_point: Jira project > Preface and Jira issue > Business context

## Sub-features

- Switch sprint and project scope, edit entries and inspect source updates. source: ui/src/main.jsx#App
- Follow work and evidence links. source: ui/src/main.jsx#Ticket
- Inspect accessible source metadata. source: ui/src/main.jsx#Source

## How to get to it (user POV)

Open Preface, switch between Active sprints and Entire project, then open the issue panel as the engineer. Product can also use Add context, Edit and Review.

## Driving it with Preface verification

Preconditions: Installed browser and dependencies, with a passing doctor.

Run `.agents/skills/verify-preface/verify.mjs drive browser`. Read the browser log for the specific interactions and assertions executed. For confirmation across roles also run `.agents/skills/verify-preface/verify.mjs drive issue-handoff`.

## Gotchas

Personal-site navigation, native link destinations, installed permissions and the complete interaction-quality checks require the [hosted procedure](live-forge.md).
