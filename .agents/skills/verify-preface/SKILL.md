---
name: verify-preface
description: Verify Preface project, sprint, issue, authoring and source-review experiences, resolver rules, the read-only issue context action and access controls. Track hosted Forge and external Codex evidence separately.
---

# Verify Preface

From the repository root, use Node 24 and the Bun version in package.json. Install dependencies with `bun ci` and Chrome for Testing with `bun run agent-browser install`. Stage newly added verifier or application sources so the isolated build includes them.

```sh
verify=.agents/skills/verify-preface/verify.mts
"$verify" doctor
"$verify" check-map
"$verify" all
```

| Command | Evidence |
| --- | --- |
| `local` | Runs every local group using a fresh copy of the working sources and the installed dependency tree per group. |
| `drive issue-handoff` | Runs the two-session Product-to-engineer browser handoff. Plain `drive` keeps this default. |
| `drive browser` | Exercises the built UI and local resolver with Chrome and a synthetic Forge bridge. |
| `drive resolver` | Exercises validation and caller-scoped resolver results using simulated services. |
| `drive agent-context` | Invokes the local Forge action with synthetic identities. Checks what it discloses and whether it attempts writes. |
| `drive live-forge`, `drive live-agent` | Records the need for manual evidence and identifies the corresponding procedure. |
| `all` | Executes every group and reports local results alongside outstanding hosted and external-client proof. |
| `cleanup` | Reports cleanup policy. Each completed drive has already removed its temporary checkout. |

Each run prints its result file path on stdout. The adjacent feature directories contain individual records and command logs, including test names and failures. Copy evidence you want to keep out of the system temporary directory. Exit 0 means all selected drives passed, 1 means a failure and 3 means a prerequisite or manual check is outstanding. Read individual records when outcomes differ.

Use the [acceptance map](features/README.md) to identify what each drive covers and which observations still require the hosted app. Complete the hosted procedures on a personal development site and capture redacted evidence separately. The local command cannot attest to an external session.
