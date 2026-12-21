# Decision history and references

Historical handoff material. For current work, start with the [Preface guide](../../README.md).

## Why this scope

Product teams learn customer needs in meetings and keep plans across SharePoint, OneDrive and Confluence. Engineering works in Jira. A project tab gives the big picture. A ticket panel brings the relevant subset into the place where implementation decisions happen. Explicit links and one parent hop avoid assigning every client constraint to every task. Source version checks help the team decide when to look again.

[Microsoft's observational study](https://www.microsoft.com/en-us/research/publication/information-needs-in-collocated-software-development-teams/) describes deferred developer questions and dependence on unavailable colleagues. The [Ericsson case study](https://link.springer.com/article/10.1007/s10664-016-9491-z) reports benefits from developers seeing the purpose of upcoming work. These studies motivate the problem. Neither validates this UI or proves a productivity improvement.

## Competitive boundaries

- [Jira Product Discovery](https://support.atlassian.com/jira-product-discovery/docs/link-an-idea-to-a-jira-issue/) already connects ideas to delivery. [Jira Releases](https://support.atlassian.com/jira-software-cloud/docs/create-a-version-in-a-classic-project/) handles related work. Reuse Jira rather than rebuilding roadmaps and release reports.
- [Sightline Planner](https://github.com/troylar/sightline-planner) is an independent file-based planner with AI proposals and a [read-only Jira Data Center helper](https://github.com/troylar/sightline-planner/blob/HEAD/docs/jira.md). Its audience overlaps, but its planning and capacity workflow differs from our Jira Cloud ticket experience. No affiliation. Use no competitor code.
- [Agent Ready](https://marketplace.atlassian.com/apps/1723229974/agent-ready-mcp-skills-for-claude-code-cursor-copilot) advertises agent briefs and MCP. [ReqDrift](https://marketplace.atlassian.com/apps/166380856/reqdrift-for-jira-excel-requirement-changes) links Excel changes to work. [Change Context](https://marketplace.atlassian.com/apps/2437230574) covers Jira field rationale. Vendor descriptions have not been independently performance-tested. Avoid first-of-its-kind claims.
- The differentiating hypothesis is the combined handoff from project rationale to a specific ticket and a reviewable source change. Test it with real users.

## Naming

The owner prefers a short, one-word name that looks natural beside Board and Backlog. No mountain theme is required. Context is the working tab label only. Throughline has a [Marketplace listing](https://marketplace.atlassian.com/apps/1058640198/throughline). Waypoint and Lens also have Jira name collisions. Sightline overlaps with the independent planner. Subtext, Aperture and Parallax were creative possibilities only. No trademark clearance or final selection. Avoid renaming or registering another app solely for branding.

## Implementation reference shelf

- [Forge setup](https://developer.atlassian.com/platform/forge/getting-started/) and [register](https://developer.atlassian.com/platform/forge/cli-reference/register/)
- [Project page](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-project-page/) and [issue context](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-issue-context/)
- [Multi-app compatibility](https://developer.atlassian.com/platform/forge/build-an-app-compatible-with-confluence-and-jira/) and [optional product installation](https://developer.atlassian.com/platform/forge/add-support-for-jira-as-an-optional-atlassian-app/)
- [Jira search](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/), [permissions](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-permissions/), [creation dialog](https://developer.atlassian.com/platform/forge/apis-reference/jira-api-bridge/createIssueModal/) and [Confluence pages](https://developer.atlassian.com/cloud/confluence/rest/v2/api-group-page/)
- [Teamwork Graph](https://developer.atlassian.com/platform/teamwork-graph/) and [its limitations](https://developer.atlassian.com/platform/teamwork-graph/limitations-and-considerations/)
