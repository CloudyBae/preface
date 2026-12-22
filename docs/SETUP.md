# Set up and run Preface

Use a personal Jira Cloud development site with fictional data. Local checks run without Atlassian credentials.

## 1. Prepare your Mac

Install Node 24 LTS (24.22.1 or newer in the 24.x series) from https://nodejs.org/en/download or use nvm install 24 followed by nvm use 24. Run in Terminal using your normal user.

    node --version
    npm install -g bun@1.5.0 @forge/cli@latest
    bun --version
    forge --version
    forge login
    forge whoami

For login, visit https://id.atlassian.com/manage-profile/security/api-tokens and select Create API token with scopes. Choose Forge, accept recommended scopes, create and copy. Paste it at the hidden prompt only. Use your personal account email. Never put your token in app code.

## 2. Run locally and install for Jira

From the Preface repository root, run these commands.

    bun ci
    bun run agent-browser install
    bun run lint
    bun run typecheck
    bun run test

The personal demo already has a registered development app and a Jira installation. The public checkout has a placeholder. Preserve the existing registration. Do not run `forge create` or register the app again. Stop if the site or identity is unclear, or if a step requires paid services or overage consent.

Use the registered checkout and a verified development build for the installed flow. The commands below apply only when a deployment or a Jira connection is needed. Set `SITE` to the personal site hostname. Review the requested scopes and skip any existing connection.

    SITE=example.atlassian.net
    forge lint
    forge deploy -e development
    forge install -e development -s "$SITE" -p jira
    forge install list -e development

Deployment updates the app code. Installation connects an app environment to a site. Start with Jira alone and leave external tools disabled.

## 3. First live walkthrough

1. Use a personal company-managed Scrum project with fictional data. Product needs project administration and Create Issues. The engineer needs Browse Projects and Create Issues without project administration. Keep the engineer out of Preface until the [first client consent check](DEMO.md). Run the setup as Product. If **Add context** is missing, check Administer Projects for this specific project. In the personal demo, adding Product to the project’s [Administrators role](https://support.atlassian.com/jira-software-cloud/docs/add-users-to-space-roles-in-your-space/) made the control appear.
2. Open Preface from project navigation or the overflow menu. In an empty project check that Entire project loads. Add an objective and an HTTPS reference, edit them and reload. Remove them and check again after reload.
3. Add an API release commitment with a date and reason. Choose **No work linked yet**. From Entire project, check cancellation inside Jira and then after creation. Canceling the association leaves the Jira issue intact. Complete a creation and confirm its link. If linking fails, retry the same issue. Use the actual keys Jira assigns.
4. Create or reuse the Client A onboarding epic and two child tasks, Add external IDs and Validate API. Start a sprint with those tasks. Keep an unrelated logging task for a negative check.
5. In the editor choose **Applies to → Entire project**. The page filter only changes what you see. Save the objective **Automate title matching** with the reason “Client A currently matches every title by hand.” Add a confirmed commitment for January 8, 2027 with the reason “Client A needs seven days to validate before January 15.” Under **Specific Jira work**, enter the epic key. Add the decision to preserve v1 responses and an HTTPS rollout reference.
6. In Active sprints, check the work items and their reasons. Open **Apps → Preface → Why this matters** on the two children and the logging ticket. Refresh an already open panel. Both children should inherit the epic commitment. Logging should receive only project background.

### Optional Confluence connection

After the Jira-only checks, connect Confluence on the same development site if needed.

    forge install -e development -s "$SITE" -p confluence

Publish or reuse Client A requirements with “External IDs are optional.” Find the numeric page ID after `/pages/` in the full URL. Add a Provider ID requirement with the reason “Client A needs to reconcile its catalog.” Enter the first task key and the page ID. Check the initial reviewed version before changing the page.

Publish a revision making external IDs required. Refresh Preface. Compare direct and inherited information, open page history and leave the warning pending through the [Codex walkthrough](DEMO.md). Afterward, acknowledge the exact version and reopen the issue. Acknowledgment updates that entry for the project without editing Jira. Test page restrictions for the engineer only after recording first consent.

## 4. Files to learn in order

- manifest.yml maps the two Jira modules to ui/dist and the backend function. The app ID is unique. The storage scope enables Forge KVS.
- src/rules.ts validates input and defines relevance and freshness. Test these rules first.
- src/index.ts implements a single workspace resolver with load, save, linkCreated, review and remove actions. It checks project permissions as the viewer, requests Jira issues and authorized page metadata, then builds a view. Each installation has separate app storage. Each project has one bounded record.
- src/read-issue-context.ts validates the action input, checks the installation and formats the shared resolver result for the caller.
- ui/src/main.tsx calls invoke, renders the project or narrow ticket view, and opens the native Jira creation modal. The review and edit states are inline to work in an iframe. The CSS lives in ui/src/style.css.
- tests/context.test.cts runs without a site. The handler tests replace Atlassian APIs with simulation.

## 5. Connect Codex in a separate test workspace

The manifest declares one read-only [Rovo MCP tool](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-mcp/) and [app metadata](https://developer.atlassian.com/platform/forge/manifest-reference/). For the two-product demo, verify the engineer can open both Jira and Confluence on the same site. The engineer needs no project administration rights. Respect page restrictions when testing sources.

The local check used Node 24.24.0, Bun 1.5.0, Forge CLI 16.2.0 and `@forge/api` 8.6.1. Authenticated `forge lint` accepted the manifest and rejected a test copy with a non-string `app.rovo.tag`. Calling the bundled `@forge/manifest` 13.11.0 schema validator directly rejected the documented `app.rovo` property. The CLI also checks the server schema. Use the CLI for the deployment check. The bundled handler refused a call that lacked both caller and installation. Forge documents optional `principal.accountId` and `installation.ari.installationId` in [function context](https://developer.atlassian.com/platform/forge/function-reference/arguments/). The SDK declares `getAppContext().installationAri` in `out/api/runtime.d.ts`. In a scoped observation on the initial installed build, Forge added `context` with `moduleKey`, `cloudId` and `userAccess` alongside `issue_key`. The model supplied only `issue_key`. Trusted caller and installation came separately from function arguments and were matched transiently on Product. See the [Rovo action payload reference](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-action/) for the general payload; this observation is specific to that invocation.

Use Codex desktop as the preferred proof client; the VS Code extension is also accepted. Use a trusted, isolated workspace with no answer fixtures. In the project's [Codex MCP configuration](https://developers.openai.com/codex/mcp/) at `.codex/config.toml`, substitute only the UUID portion of the registered app ID. Keep tokens out of this file.

```toml
[mcp_servers.preface_demo]
url = "https://mcp.atlassian.com/forge/<appId>"
```

The CLI bundled with the VS Code Codex extension (extension 26.1215.61830, CLI 0.179.0) read a synthetic endpoint in the trusted test workspace. It did not load that entry in the untrusted or sibling workspaces. `preface_demo` names the local server. Separately, the Codex desktop bundle client version 0.179.0 invoked `get_work_context_development` for the personal Product profile. The initial build rejected the context fields added by Forge. In development version 2.12.0, the same client retrieved seven entries for a single fictional ticket with the tunnel off. The direct reason matched the Jira panel. Inherited and project context and the pending source review were present. The engineer could read Jira, but the first tool call failed while the account lacked Confluence access. After gaining ordinary Confluence access, the same non-admin client retrieved context without new OAuth. On development version 2.19.0 it returned seven entries twice. No separate app consent prompt appeared. This leaves first-use refusal unverified. See the [hosted observations](../ACCEPTANCE_CRITERIA.md#hosted-codex-observations).

Keep administrator exposure off until the [client verification procedure](../.agents/skills/verify-preface/features/live-agent.md) calls for the read tool on the designated personal installation. Distinguish the admin setting, client OAuth and the user's [Connected apps grant](https://developer.atlassian.com/platform/forge/read-jira-issues-with-a-rovo-mcp-tool/). A failed caller-scoped read must return no protected facts. Never substitute app permissions.

## 6. Iterate and troubleshoot

    bun run lint
    bun run typecheck
    bun run test
    forge lint
    forge deploy -e development
    forge logs -e development

Refresh Jira. Only after permissions or major-version changes, run forge install --upgrade -e development -s "$SITE" -p jira and check Confluence connection. Deploy is not install. A bare Vite browser tab cannot use Forge's bridge. Missing ui/dist means build first. Missing controls means check project admin rights. Active sprints uses openSprints() across the project, not a board ID. With no sprint data the app defaults to Entire project. After adding issues Jira search can lag. Refresh after indexing. A missing Confluence page can mean access, configuration or an incorrect ID.

## 7. Demo boundaries

Use only data safe to share within this demo project. Jira administrators with Administer Projects can change context and acknowledge versions. Anyone who can browse the project may see project-wide entries. A project-visible HTTPS link is not a synced document. Page checks read metadata at refresh, not body diffs. There is no notification service, Microsoft ingestion, TWG discovery or LLM. The design is simpler than the concept artwork.

One project record is capped at 25 items, 8 associations each and the first 50 sprint issues. Edits check the revision but concurrent writes are not transactional. Use one editor for this demo. Keys are project-local and renamed, moved, deleted or inaccessible issues can hide an association. Use a fresh project for a clean demo. Before production add robust conflict handling, recovery for missing links, stable issue IDs, pagination, audit logs, app-specific authorization, real tenant tests and accessibility review.

## 8. Development boundary

Use the [personal development walkthrough](DEMO.md). Production deployment, distribution, billing consent, public sharing and contest submission are outside this run.
