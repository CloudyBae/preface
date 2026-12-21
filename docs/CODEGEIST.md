# Codegeist 2026 • submission notes

[Competition](https://codegeist2026.devpost.com/) · [Official rules](https://codegeist2026.devpost.com/rules) · [Developer console](https://developer.atlassian.com/console/myapps/) · [Sharing](https://developer.atlassian.com/platform/forge/distribute-your-apps/)

Deadline checked December 20, 2026 — December 22 at noon Pacific, 2 PM in Plano, Texas. Aim for Apps for Software Teams. Verify eligibility, ownership, third-party permissions and the live submission form. Technical implementation, design, impact, innovation and presentation have equal weight.

## Draft pitch

Engineers can implement a well-written ticket and still miss a customer commitment. Context brings product decisions, deadlines and their supporting sources into Jira. Product links a fact once. Engineers see why their work matters and when the linked source needs another look.

## Production checklist

1. Finish the live P0 checks. Run npm test, npm run build and forge lint. On the user's go-ahead run forge deploy -e production. Development records do not transfer.
2. In Distribution choose Sharing so outside judges can install. Use the generated link and keep it working through judging. Verify Jira first, then the optional same-site Confluence connection. Avoid licensing or Marketplace submission that interferes with link distribution.
3. Have a clean-site tester follow the [demo walkthrough](DEMO.md). Include all configuration details, roles, permissions and any integration setup. No real customer data.
4. Record working software. Use a publicly accessible YouTube video under five minutes. Follow the official restrictions on third-party marks and copyrighted materials. Do not present the concept images as working screens.
5. Complete all Devpost fields, including functionality, Forge implementation, installation link, setup instructions, category, public video, and applicable bonus explanations. Verify access before submission. No submission or publication has been performed.

## Four-minute demo

| Time | Show |
|---|---|
| 0:00–0:25 | Open the ambiguous ticket and ask why the API must ship on January 8. |
| 0:25–1:05 | Link the client commitment to the epic once. Reveal the seven-day validation window in the sprint workspace. |
| 1:05–1:45 | Open a child ticket. Show the inherited commitment, the direct requirement and the decision. Contrast an unrelated task. |
| 1:45–2:35 | Publish a Confluence edit, refresh and open its version warning. Inspect the actual change in Confluence. |
| 2:35–3:20 | Create a validation follow-up, confirm its association and acknowledge the reviewed page version. |
| 3:20–4:00 | Reopen Jira. Show what changed and what still needs human action. Close with measured results only if available. |

Demonstrate the required Codex retrieval after it works live. Teamwork Graph is an optional separate prize path. TWG requires ingesting graph data or consuming the graph API. Atlassian MCP requires tools exposed through rovo:mcp. Neither is in this starter. A displayed JSON snippet or TWG CLI invocation alone is insufficient.
