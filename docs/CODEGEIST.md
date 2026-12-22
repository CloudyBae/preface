# Codegeist 2026 • submission notes

[Competition](https://codegeist2026.devpost.com/) · [Official rules](https://codegeist2026.devpost.com/rules) · [Developer console](https://developer.atlassian.com/console/myapps/) · [Sharing](https://developer.atlassian.com/platform/forge/distribute-your-apps/)

Deadline checked December 20, 2026 — December 22 at noon Pacific, 2 PM in Plano, Texas. Aim for Apps for Software Teams. Verify eligibility, ownership, third-party permissions and the live submission form. Technical implementation, design, impact, innovation and presentation have equal weight.

## Draft pitch

Engineers can implement a well-written ticket and still miss a customer commitment. Preface brings product decisions, deadlines and their supporting sources into Jira. Product links a fact once. Engineers see why their work matters and when the linked source needs another look.

## Production checklist

1. Finish the live P0 checks. Run `bun run lint`, `bun run typecheck`, `bun run test` and authenticated `forge lint`. Obtain explicit authorization before production deployment, sharing, video publication or submission. Development records do not transfer.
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
| 2:35–3:20 | Show Product confirming one validation follow-up. Reuse the confirmed issue. Keep the warning pending and the private marker off screen. |
| 3:20–4:00 | Show Codex retrieval only after verifying it in Codex desktop or the VS Code extension. Keep the warning pending until the engineer has completed the check. Show what still needs human review. |

The manifest declares a read-only Rovo MCP tool. The [non-admin engineer retrieved context](../ACCEPTANCE_CRITERIA.md#hosted-codex-observations) through the client bundled with Codex desktop. Verify the visible desktop interaction separately before filming. Teamwork Graph is a separate optional prize path. Preface does not use the graph API. A displayed JSON example or a TWG CLI invocation cannot demonstrate the required agent retrieval.
