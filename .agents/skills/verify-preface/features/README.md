# Local Product-to-engineer handoff

Start with an installed Preface checkout and the test browser. Drive the built UI through the synthetic Forge bridge with separate Product and engineer sessions.

The [issue handoff](issue-handoff.md) covers project selection, the simulated Jira create callback, explicit link confirmation and engineer readback after reload. The Jira modal and issue ID, permissions, storage and product data are supplied by the fixture. A pass proves the UI and local resolver interaction for that fixture. Actual Jira creation, permission enforcement on Atlassian, Confluence and Codex retrieval need independent verification.

## Toolkit paths

- `.agents/skills/verify-preface/`
- `tests/e2e/`
- `tests/support/forge.cjs`
