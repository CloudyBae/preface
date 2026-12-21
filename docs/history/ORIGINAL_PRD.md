# Product brief • Know why the work matters

Historical handoff material. For current work, start with the [Preface guide](../../README.md).

Historical starter brief. Use the [consolidated specification](../../PREFACE-PRD.md) and [AI amendment](../../PREFACE-AI-CONTEXT.md) for current requirements.

An engineer opens a ticket to add an ID. The client depends on it for automatic title matching, needs seven days for validation and just revised the specification. The ticket alone may reveal none of this. Put that information beside the work, with a way to check the original source.

**Primary user** — the engineer selecting or implementing a ticket. Product establishes business context once. Engineering leads contribute constraints and decisions. A future agent can consume the same authorized facts.

## P0 experience

1. Product opens a Jira project tab. Entire project shows longer-term priorities, customer commitments, decisions and sources. Proposed and target items must remain visibly distinct from commitments.
2. Product adds one piece of context and links it to an epic, specific work, or the project. It stays editable. Start with a project admin acting as Product on the demo tenant. Ordinary product users do not automatically have edit access.
3. Active sprints puts current outcomes, source changes, dated commitments and ticket rationale together. Always show why a deadline exists. Keep broader context one toggle away. Use Entire project if no sprint is available.
4. An engineer opens a ticket and sees the reason, dates, constraints, decisions and source links. Label direct, inherited and project-wide information separately. A related document alone is insufficient evidence of a binding requirement.
5. A page version change signals a review. The reviewer inspects the source and chooses whether to update Jira or create follow-up work. Acknowledgment alone changes no ticket.
6. Create issue opens Jira's own form. Once Jira creates the issue, explicitly save its relationship to the originating item.

## Information contract

| Input | Meaning |
|---|---|
| Type | Objective, Commitment, Requirement, Decision or Reference |
| Title and reason | Short statement and why it matters, both required |
| Status | Confirmed, Target or Proposed |
| Owner | Free-text contact in the starter, not authenticated identity |
| Date | Optional calendar date. Explain the reason in the text |
| Source | One numeric same-site Confluence page ID or one external HTTPS link |
| Applies to | Comma-separated Jira issue keys or IDs. Blank is project-wide |

Confirmed objectives can supply the featured summary. Show the relevant client in the title or rationale. Annual periods, client folders and separate roadmap records are visual suggestions, not additional required database tables.

## Release boundary

Two Forge placements, five user experiences. Keep Jira authoritative for ticket facts and Confluence for source documents. SharePoint and OneDrive are links only. Preserve the ability to run on Jira alone. No Microsoft ingestion, custom search, vector database, AI summaries, background polling, forecasting, standalone roadmap editor, chatbot or new AWS infrastructure.

After P0, trial one Teamwork Graph suggestion and one read-only MCP tool. Each must earn its place with working evidence. Do not add a dedicated AI dashboard or claim automated requirements analysis.
