# Context • Mac handoff

Historical handoff material. For current work, start with the [Preface guide](../../README.md).

Open this entire **Context-Forge** directory in Codex on your Mac. The correct root contains manifest.yml, package.json and AGENTS.md. You do not need the original conversation. The app is named Preface. Earlier handoff materials and concept images use its working label, Context.

## First message to paste into Codex

> Read AGENTS.md and START_HERE.md, then the linked product and engineering notes. Inspect the five PNGs in mockups and compare them with the actual source. Run npm ci, npm test and npm run build. Work through IMPLEMENTATION_PLAN.md in order, starting with a failing test for any defect you fix. Continue with local work if Forge login is unavailable. Use TypeScript incrementally. Verify the five human experiences and actual Codex context retrieval. Show me the exact commands for any Mac or Atlassian step you cannot run. Report what you changed, what passed locally, and what still needs a real tenant. Do not publish, submit, or use company systems.

## Where to start

| Need | Read |
|---|---|
| Start from a fresh Mac and register once | [README](../SETUP.md) |
| Understand the user and the agreed scope | [Product specification](../../PREFACE-PRD.md) and [required coding-agent retrieval](../../PREFACE-AI-CONTEXT.md) |
| Compare all five target screens | [Visual guide](../DESIGN.md) or open mockups/index.html in Safari |
| Follow one request from Jira to storage | [Architecture](../ARCHITECTURE.md) |
| Find remaining implementation work | [Execution order](../plans/IMPLEMENTATION_PLAN.md) |
| Verify happy paths, permissions and failures | [Acceptance criteria](../../ACCEPTANCE_CRITERIA.md) |
| Review evidence, competitor findings and naming | [Research notes](RESEARCH.md) |
| Plan the video and installation | [Codegeist](../CODEGEIST.md) and [judge instructions](../DEMO.md) |

## What is here today

This is a runnable starter for an unregistered Forge app. The React views, Forge handler, storage, rule tests, native issue dialog integration and Confluence version check are present. Everything from the original starter is unpacked directly here, including its lockfile. No nested app ZIP. The source has not been rewritten to match the mockups.

Local baseline during packaging: clean dependency installation, four Node tests, Vite build and local manifest validation. The resolver tests simulate Jira, Confluence and storage. No live site, credentials, real Forge lint, hosted installation, production data or video is included. Do not infer API behavior from visual examples.

## First local checkpoint

Use Node 24 LTS. In Terminal inside this directory run

    npm ci
    npm test
    npm run typecheck
    npm run build

Run Forge commands in this same folder. Inspect manifest.yml before registering. If you already registered a copy, keep its real app ID and use its matching environment rather than registering another app. An all-zero ID is a placeholder. The app expects Jira's iframe bridge, so opening ui/dist/index.html directly will not run it. The separate mockup gallery works offline.

Keep the Mac awake with Codex running to continue a paired local session from mobile. Pairing does not migrate chat history. This folder supplies the context.
