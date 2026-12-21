# Visual guide • five views of one product

Design the handoff in order. Product records an unlinked customer commitment and later creates Jira work from it. Engineers start on their active board, reach Preface through project navigation and follow the reason to the ticket and source. Reserve Create Jira issue and link confirmation for the Product demo account.

Open the local [gallery](../mockups/index.html) or the individual PNGs below. These are concept images. The approved behavior below takes precedence over illustrative labels, example years and fabricated data. Jira owns the surrounding navigation, issue content and panel placement. Implement only the body of the Forge module. Never use a mockup as the application background.

| Image | What the viewer should notice first | Implementation decision |
|---|---|---|
| [01 Entire project](../mockups/01-project.png) | Annual goal and whose problem it solves | Keep dates, priorities, decision evidence and sources close. Group by topic when available. Flat references are acceptable for P0. |
| [02 Active sprint](../mockups/02-sprint.png) | The sprint goal, then what needs review | Pair each issue with its reason. The starter aggregates open sprints in a project, so use “Active sprints” unless an individual sprint is actually selected. |
| [03 Ticket panel](../mockups/03-ticket.png) | Source warning, rationale and constraints | Fit Jira's narrow right rail. Show origin separately from the source. TITLE-100 is the epic and ADR-014 is a document. |
| [04 Review](../mockups/04-review.png) | The versions and work to check | P0 uses an inline state and an Open Confluence action. Omit red and green excerpt comparisons unless real authorized revisions were fetched and compared. Never infer a changed requirement from a page edit alone. |
| [05 Add context](../mockups/05-add-context.png) | One form linking a reason to several issues | Keep the current text inputs for owner, IDs and keys if time is tight. Offer explicit choices for Project-wide, Linked to work and No work linked yet. Show unlinked plans in Entire project. Explain the shared review baseline. |

## Visual direction

Use generous spacing, dark navy text, Jira-blue actions, a restrained lilac header, subtle sage status treatments and amber attention notices. Avoid excessive cards, large decorative art and repeated Jira chrome. Use text plus an icon for status. Provide visible focus, keyboard navigation, long-title wrapping and clear loading, permission, empty and retry states. Keep the review action visible without horizontal scrolling at narrow widths. The mountain motif is optional.

The project tab and issue panel should display the same underlying facts. The example issue deliberately says “when available” to show how the ticket and a later requirement can diverge. Do not infer that a ticket is defective.
