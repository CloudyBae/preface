---
name: verify-preface
description: Verify the Preface Product-to-engineer issue handoff locally through two agent-browser sessions.
---

# Verify the Preface issue handoff

From the repository root, use Node 24 and the Bun version pinned in package.json. Install the checkout dependencies with `bun ci` and the test browser with `bun run agent-browser install` if needed.

```sh
verify=.agents/skills/verify-preface/verify.mjs
"$verify" doctor
"$verify" drive
"$verify" cleanup
"$verify" check-map
```

Doctor checks the tool versions. Drive takes a fresh copy of the tracked application and harness sources, builds the UI and runs the [issue handoff](features/issue-handoff.md) against a loopback server. Each drive owns its temporary checkout, fixture and browser sessions. The harness closes its sessions and server. The verifier removes the checkout on return.

Drive prints the path to result.json in the system temporary directory. Read it and the adjacent build and browser logs before accepting a run. The verdict and logs survive cleanup. Copy evidence elsewhere for long-term retention. A failed or blocked result leaves the handoff unverified. Check-map checks source names only.

See the [feature map](features/README.md) for scope and outstanding live checks.
