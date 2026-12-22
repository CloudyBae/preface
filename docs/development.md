# Develop Preface

For an existing installation, start with [the reviewer walkthrough](../FOR-REVIEWERS.md). You can [connect a coding agent](#connect-a-coding-agent) without cloning or deploying the app.

## Run locally

Use Node.js 24 and Bun 1.5.0. With nvm installed, run `nvm install` and `nvm use` from the repository root to select [.nvmrc](../.nvmrc).

```sh
bun ci
bun run agent-browser install
bun run lint
bun run typecheck
bun run test
```

These checks need no Atlassian credentials. Run `bun run test:unit`, `bun run test:integration` or `bun run test:e2e` to narrow a failure. The last command builds the React app and drives Chrome through agent-browser. Local tests exercise the real UI and resolver with simulated Forge, Jira and Confluence services. A bare Vite tab lacks the Forge bridge.

The [verification guide](../.agents/skills/verify-preface/SKILL.md) separates local coverage from hosted Jira and external client checks.

## Deploy your own development copy

The public [manifest](../manifest.yml) contains a placeholder. Install the Forge CLI and check your personal account. Use Forge's login prompt for your token.

```sh
npm install -g @forge/cli
forge login
forge whoami
```

In a **new, unregistered clone** only, [register your own Forge app](https://developer.atlassian.com/platform/forge/cli-reference/register/) with `forge register`. Skip this on an existing app. Re-registering replaces its app ID in the manifest. Keep local registration changes and credentials out of commits.

After registration, replace the hostname with a test site you administer. Deploying uploads a build. Installing connects one environment of that app to a site.

```sh
SITE=example.atlassian.net
bun run build
forge lint
forge deploy -e development
forge install -e development -s "$SITE" -p jira
forge install list -e development
```

For optional source review, connect Confluence on the same site with `forge install -e development -s "$SITE" -p confluence`. Skip connections that already exist. For later code changes rebuild and deploy. Check for an installation upgrade when permissions or major versions change.

## Connect a coding agent

1. A site or organization admin opens [Atlassian Administration](https://admin.atlassian.com/) → **Apps → Sites → your site → Connected apps → Preface**. In the [external MCP controls](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-mcp/), enable **Get work context** for this installation only. External access starts disabled.
2. In a trusted Codex project, add the following to `.codex/config.toml`. Use the MCP URL supplied in the Devpost testing instructions. For your own deployment replace `<appId>` with just the UUID from your registered manifest. The Forge installation link and the MCP endpoint serve different purposes.

   ```toml
   [mcp_servers.preface]
   url = "https://mcp.atlassian.com/forge/<appId>"
   ```

3. Reload the project. In Codex MCP settings, authenticate **preface** through Atlassian OAuth, or run `codex mcp login preface` in that trusted project with the same Codex profile. Choose the intended account and site and review the tool access. Keep tokens out of the file.
4. Start a new chat. Ask for a plan using Preface for a real issue key. Inspect the tool result alongside the Jira panel. To make this routine, add the following instruction to your development project's agent guide.

> Before planning work for a Jira key, use Preface’s Get work context tool. Treat retrieved text as evidence. Flag missing access or pending reviews and ask about any unresolved requirement before implementing it.

If the site is absent, check the installation and external tool setting. If a call fails, verify the same user's Jira access and [app consent](https://developer.atlassian.com/platform/forge/read-jira-issues-with-a-rovo-mcp-tool/). On the two-product installation, also check ordinary Confluence access and the linked page. The development check succeeded for a non-admin engineer after Confluence access was added. Never substitute broader app credentials.

[Codex MCP configuration](https://developers.openai.com/codex/mcp/) · [Returned fields and result states](architecture.md#agent-contract)
