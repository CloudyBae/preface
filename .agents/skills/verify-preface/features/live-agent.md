# Retrieve business context from Codex and Rovo

Check Codex and the Rovo skill separately. Each should receive the same permitted context as the issue panel for one real key.

proof: observable
entry_point: Fresh Codex desktop or VS Code extension thread in a separate personal workspace, or a Rovo agent with Understand Jira work enabled

## Sub-features

- Validate the request and caller before returning authorized facts. source: src/read-issue-context.ts#readIssueContext
- Include scope, origin and source uncertainty in each result. source: src/read-issue-context.ts#projectEntry
- Use the explicit key even when Rovo includes an unrelated page. source: src/read-issue-context.ts#validHostedContext

## How to get to it (user POV)

Use the personal test app and data from the [hosted Jira procedure](live-forge.md). Start outside any checkout containing the fixture or expected answer. Supply only the approved standing retrieval instruction and real key.

## Driving it with Preface verification

Preconditions: Use the private registration for the designated personal development installation. The public manifest has a placeholder. Follow the [setup guide](../../../../docs/development.md#connect-a-coding-agent) in a separate trusted workspace. Keep external exposure off initially. Preserve an engineer account that has never granted Preface access.

Run `.agents/skills/verify-preface/verify.mts drive live-agent` to identify the manual gate. Use Codex desktop by default. A real invocation from its VS Code extension also qualifies. Record the client and distinguish a call through the bundled client from an interaction with its graphical interface. Capture the build, role, discovered tool name, sanitized input and machine-readable result separately from generated prose. Compare trusted identities transiently. Retain only role labels and match results for those comparisons. Omit credentials, account IDs, installation IDs and protected source details.

### First connection

1. With external access off, check discovery and an attempted invocation. Confirm the tool is absent and unreachable. Check the intended installation and client connectivity separately.
2. In Atlassian Administration, select only the Preface read tool on this personal installation. Keep Product and engineer sessions separate. Verify that the consented Product client can read the marker on the confirmed key. Compare the platform-supplied caller and installation to their expected values.
3. Establish engineer client OAuth before granting personal Preface app access. Attempt the same read and require refusal with zero facts. Record a refusal before handler execution at the client boundary. A missing connection or service outage is inconclusive.
4. Grant personal Preface consent. Retry as the engineer with only consent changed. Check the trusted caller and installation and compare the two roles' expected distinct authorized results. If the grants combine, trusted bindings cannot be verified or unexpected facts appear, disable exposure and leave the affected checks open.

### Acceptance scenarios

1. **AT15 Actual retrieval.** Store a harmless marker only in Preface. In a fresh Codex thread, ask for work on the confirmed ticket by key. Use the standing instruction without supplying the answer. Verify the actual invocation and the exact marker in its structured result. Keep it out of prompts, repository files and other sources. Change the reason only in Preface, then repeat in a fresh thread and check for the new marker.
2. **AT16 Scope parity.** As the same caller compare entries, origin and source in the raw result and issue panel for the child, sibling, grandchild and unrelated issue. Verify direct precedence, one-hop inheritance, deduplication and background. Include unlinked, newly confirmed and unrelated-client controls.
3. **AT17 Freshness.** Record reviewed/current versions, publish a typo-only edit, then retrieve twice. Require both versions and neutral uncertainty. Check both reads leave the baseline intact. Acknowledge in Preface, then retrieve again.
4. **AT18 Isolation.** Compare permitted non-admin, inaccessible issue and nonexistent issue results. Revoke page access and repeat. Test missing user consent, separate project and separate authorized personal installation. Require equivalent safe denials and absence of private data, hidden counts and cross-installation facts. Use a distinct test phrase for each site. Check the full result on both installations for its own phrase and the absence of the other. Keep unavailable extra sites or identities blocked.
5. **AT19 Read-only contract.** Submit one valid key, then invalid key, multiple keys, extra identity fields and mutation input. Require structured data for the valid call and rejection for invalid input. Seed instruction-like authored text. Check it remains inert and compare storage, Jira, Confluence and review baseline before and after.
6. **AT20 Incomplete information.** Record distinct observations for authorized empty, background-only, unavailable dependency and disconnected client. The answer must convey uncertainty on failure. Require an absent invocation when discovery itself fails.
7. **AT21 Developer outcome.** In a fresh thread request an implementation plan for the key. Inspect the separate invocation and answer. Require the actual date rationale, v1 compatibility regression test and a precise question about optional versus required IDs before the implementation decision.

## Native Rovo skill

On the personal development site, follow [Try the Rovo skill](../../../../FOR-REVIEWERS.md#try-the-rovo-skill) using an agent with the installed skill. A bare action invocation proves only the tool. Record skill selection separately from the tool invocation and the generated answer. If the skill is absent or the client hides selection, keep that observation open.

Ask about a child with a changed source. Compare the issue panel with the tool’s requested key, origins and source status. Check that the brief distinguishes recorded constraints from recommendations and asks about the unresolved requirement. Repeat with an unavailable ticket and verify that the agent invents no facts. The requests must leave saved entries and the review baseline unchanged.

## Gotchas

A tool listing, a local fixture, a pasted response or an answer inferred from the repository cannot establish external retrieval. If a step fails, retain its sanitized error and last successful stage. Keep raw credentials and restricted source content out of evidence.
