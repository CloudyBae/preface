# Preface

Preface brings customer commitments, deadlines and their rationale into Jira. Product records a commitment and creates the issue. An engineer opens Preface from Jira to understand why the work matters. The MVP also requires Codex to retrieve the same authorized context from an issue key.

**Start with the [implementation plan](docs/plans/IMPLEMENTATION_PLAN.md)** for the next small work package, its dependencies and the evidence needed to finish it.

| If you need to… | Open |
| --- | --- |
| Understand the MVP and its business rules | [Product requirements](PREFACE-PRD.md) and [coding-agent amendment](PREFACE-AI-CONTEXT.md) |
| Decide whether a feature is done | [Acceptance criteria](ACCEPTANCE_CRITERIA.md) |
| Set up your Mac and run Preface | [Development setup](docs/SETUP.md) |
| Understand the Forge resolver, storage and permissions | [Architecture](docs/ARCHITECTURE.md) |
| Compare the UI with the drafts | [Design guide](docs/DESIGN.md), [five original mockups](mockups/index.html) and [interactive prototype](mockups/preface-prototype.html) |
| Walk through the product as Product and Engineering | [Development demo](docs/DEMO.md) |

The Forge backend lives in `src/`, the Jira UI in `ui/src/`, and resolver tests in `tests/`. Run the local checks from the repository root with Node 24.

```sh
npm ci
npm test
npm run typecheck
npm run build
```

The [original handoff](docs/history/ORIGINAL_HANDOFF.md) and [research notes](docs/history/RESEARCH.md) preserve the project background. This Mac also holds previous plan revisions and their evidence in `docs/archived-plans/`. [Codegeist notes](docs/CODEGEIST.md) cover the contest separately.
