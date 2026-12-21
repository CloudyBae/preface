# Set up and run Preface

A small Jira Cloud demo. Use an isolated personal developer site and fictional data. No AWS, server, model credentials, or production company access is needed. This is an unregistered starter. It does not include a hosted installation link.

## 1. Prepare your Mac

Install Node 24 LTS (24.22.1 or newer in the 24.x series) from https://nodejs.org/en/download or use nvm install 24 followed by nvm use 24. Run in Terminal using your normal user.

    node --version
    npm install -g bun@1.5.0 @forge/cli@latest
    bun --version
    forge --version
    forge login
    forge whoami

For login, visit https://id.atlassian.com/manage-profile/security/api-tokens and select Create API token with scopes. Choose Forge, accept recommended scopes, create and copy. Paste it at the hidden prompt only. Use your personal account email. Never put your token in app code.

## 2. From the extracted context folder

    bun ci
    bun run lint
    bun run test
    bun run typecheck
    bun run build

Only proceed on a personal development site with no paid services or overage consent. Registration is currently blocked at billing consent. When an authorized path exists, provision the site with `forge site provision` and, if the manifest still has its placeholder ID, run `forge register Preface` once. The placeholder ID in manifest.yml becomes your real app ID. Choose your personal development space when prompted. If a previous registration succeeded, keep its manifest. Do not run forge create on this folder.

Keep the demo site hostname only, without https or slash. Use it below in place of example.atlassian.net.

    SITE=example.atlassian.net
    forge lint
    forge deploy -e development
    forge install -e development -s "$SITE" -p jira
    forge install -e development -s "$SITE" -p confluence
    forge install list

Accept installation scopes after reviewing them. The first install enables the project tab. The second enables same-site page version checks. If already connected, skip that connection. Alternatively use Atlassian Administration > Apps > select site > Connected apps > Preface and manage its connections. Grant the app access in Jira when prompted. You can skip Confluence and use HTTPS references alone.

## 3. First live walkthrough

1. In Jira create a company-managed Scrum software project. Use separate Product (project administrator) and engineer (project reader with ordinary Jira Create Issues permission) demo accounts. Begin as Product. Use the actual keys Jira assigns throughout.
2. Create an epic called Client A onboarding. Add two tasks under it, Add external IDs and Validate API. Create a sprint in Backlog, move the tasks into it and start it. Keep a third unrelated task for a negative check.
3. Publish a normal Confluence page on that site called Client A requirements. Write "External IDs are optional." Find the numeric ID after /pages/ in its full page URL. A short share URL won't work.
4. In the Jira project's navigation, open Preface (development), checking the overflow menu if needed. Use Entire project > Add context. Save an Objective called Automate title matching. Enter "Client A currently matches every title by hand" as its reason. Under Applies to, select Entire project to make this general background.
5. Add a Commitment called API release, Confirmed, Jan 8 2027, with reason "Client A needs seven days to validate before Jan 15." Select Specific Jira work and supply the epic key. Add a second commitment for onboarding Jan 15 if desired.
6. Add a Requirement called Provider ID with reason "Client A needs to reconcile its catalog." Select Specific Jira work and enter the first task key and numeric Confluence ID. The current version is the initial reviewed baseline. Optionally add a Decision for the epic about preserving v1 responses and an HTTPS Reference for the rollout plan.
7. Select Active sprints. Check the two work items and their reasons. Open the first Jira issue, expand Business context on the right and compare direct versus inherited information. The sibling receives the commitment only, plus project background. The unrelated task receives only project background.
8. Publish a second version changing optional to required. Refresh Preface. Review the version alert and open Confluence history. Correct the Jira acceptance criteria manually if needed. Mark the new version reviewed. Reopen the ticket to check the alert cleared. This acknowledges that source for that context item across the project. It does not edit work items.
9. As Product, record a new customer commitment with No work linked yet. From its card in Entire project, open Jira creation. Submit Jira’s native form and confirm the new association in Preface. Canceling confirmation leaves the created issue intact. If linking fails, retry the association with the existing issue.
10. Reserve the engineer’s first hosted Preface use for the external consent observation in the [development walkthrough](DEMO.md). Run all earlier Jira setup as Product. After recording the engineer’s first-use state, start on the active board, open Preface through project navigation, and follow the customer rationale to the issue. Verify the reason and source and that no Preface issue-creation control appears. Restrict the page for that user, refresh and verify the unavailable state and absence of page details. Test a user with no access to a linked issue. Test a stale review by publishing again while the review page is open.

## 4. Files to learn in order

- manifest.yml maps the two Jira modules to ui/dist and the backend function. The app ID is unique. The storage scope enables Forge KVS.
- src/rules.js validates input and defines relevance and freshness. Test these rules first.
- src/index.js implements a single workspace resolver with load, save, linkCreated, review and remove actions. It checks project permissions as the viewer, requests Jira issues and authorized page metadata, then builds a view. Each installation has separate app storage. Each project has one bounded record.
- ui/src/main.jsx calls invoke, renders the project or narrow ticket view, and opens the native Jira creation modal. The review and edit states are inline to work in an iframe. The CSS lives in ui/src/style.css.
- tests/context.test.cjs runs without a site. The handler tests replace Atlassian APIs with simulation.

## 5. Iterate and troubleshoot

    bun run lint
    bun run test
    bun run typecheck
    bun run build
    forge lint
    forge deploy -e development
    forge logs -e development

Refresh Jira. Only after permissions or major-version changes, run forge install --upgrade -e development -s "$SITE" -p jira and check Confluence connection. Deploy is not install. A bare Vite browser tab cannot use Forge's bridge. Missing ui/dist means build first. Missing controls means check project admin rights. Active sprints uses openSprints() across the project, not a board ID. With no sprint data the app defaults to Entire project. After adding issues Jira search can lag. Refresh after indexing. A missing Confluence page can mean access, configuration or an incorrect ID.

## 6. Demo boundaries

Use only data safe to share within this demo project. Jira administrators with Administer Projects can change context and acknowledge versions. Anyone who can browse the project may see project-wide entries. A project-visible HTTPS link is not a synced document. Page checks read metadata at refresh, not body diffs. There is no notification service, Microsoft ingestion, TWG discovery, agent tool or LLM. The design is simpler than the concept artwork.

One project record is capped at 25 items, 8 associations each and the first 50 sprint issues. Edits check the revision but concurrent writes are not transactional. Use one editor for this demo. Keys are project-local and renamed, moved, deleted or inaccessible issues can hide an association. Use a fresh project for a clean demo. Before production add robust conflict handling, recovery for missing links, stable issue IDs, pagination, audit logs, app-specific authorization, real tenant tests and accessibility review.

## 7. Development boundary

Use the [personal development walkthrough](DEMO.md). Production deployment, distribution, billing consent, public sharing and contest submission are outside this run.
