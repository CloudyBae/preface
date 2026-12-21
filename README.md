# Preface

Preface brings customer commitments, deadlines and their rationale into Jira. Product records a commitment and creates the issue. An engineer opens Preface from Jira to understand why the work matters. The MVP also requires Codex to retrieve the same authorized context from an issue key.

**Start with the [implementation plan](docs/plans/IMPLEMENTATION_PLAN.md)** for the next small work package, its dependencies and the evidence needed to finish it.

| If you need to… | Open |
| --- | --- |
| Understand the MVP and its business rules | [Product requirements](PREFACE-PRD.md) and [coding-agent amendment](PREFACE-AI-CONTEXT.md) |
| Verify the whole app and inspect remaining live checks | [Verifier commands](.agents/skills/verify-preface/SKILL.md) and [acceptance coverage](.agents/skills/verify-preface/features/README.md) |
| Decide whether a feature is done | [Acceptance criteria](ACCEPTANCE_CRITERIA.md) |
| Set up your Mac and run Preface | [Development setup](docs/SETUP.md) |
| Understand the Forge resolver, storage and permissions | [Architecture](docs/ARCHITECTURE.md) |
| Compare the UI with the drafts | [Design guide](docs/DESIGN.md), [five original mockups](mockups/index.html) and [interactive prototype](mockups/preface-prototype.html) |
| Walk through the product as Product and Engineering | [Development demo](docs/DEMO.md) |

The Forge backend lives in `src/`, the Jira UI in `ui/src/`, and resolver tests in `tests/`. Use Bun 1.5.0 to install dependencies and run scripts. The resolver tests and the hosted Forge functions use Node 24. GitHub Actions runs these checks when a pull request is opened, reopened or updated.

```sh
bun ci
bun run lint
bun run typecheck
bun run agent-browser install
bun run test
```

`bun run test` runs all three suites. Install Chrome once per machine using the command above. The E2E suite builds the UI before opening it.

| Command | What it checks |
| --- | --- |
| `bun run test:unit` | Context validation, direct and inherited relevance, and freshness rules. |
| `bun run test:integration` | The Forge resolver’s public handler against in-memory Jira, Confluence and storage fixtures, including permission changes, confirmation retries, ticket relevance, sprint failures, and input limits. |
| `bun run test:e2e` | Authoring, sprint filtering, issue handoff and source review in Chrome through the built React UI and the real resolver. The local fixture supplies the Forge bridge, Jira dialog and Atlassian services. |

Personal-site installation, hosted permissions and Codex retrieval have separate live checks in the [development walkthrough](docs/DEMO.md).

The strict TypeScript check covers the resolver, React UI, tests, verifier, and prototype source. After editing the interactive mockup, run `bun run build:prototype` to regenerate the standalone HTML.

Oxlint checks the resolver, UI, tests, verifier and prototype sources. Correctness, suspicious code and performance findings fail CI by default. Style, pedantic and experimental findings are advisory. The lint configuration lists legacy exceptions by file and keeps type-aware safety checks on TypeScript sources.

The [original handoff](docs/history/ORIGINAL_HANDOFF.md) and [research notes](docs/history/RESEARCH.md) preserve the project background. This Mac also holds previous plan revisions and their evidence in `docs/archived-plans/`. [Codegeist notes](docs/CODEGEIST.md) cover the contest separately.
