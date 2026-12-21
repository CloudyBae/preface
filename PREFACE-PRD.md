# Preface | Product requirements document

**The context behind the work.**  
Version 1.0 · December 20, 2026 · Jira Cloud on Atlassian Forge · Codegeist MVP and longer-term vision

**Audience** Product owner, engineers, designers, QA and Codex working in the existing repository.  
**Status** Consolidated product brief for implementation and gap analysis. This is a specification, not a report of completed features. The owner's current instructions take precedence. Section 12 separates proposed defaults from prior scope decisions.

## 1. Product decision

Build a Jira project workspace and a companion issue panel. Product records a customer commitment or decision once and connects it to work. An engineer opening the sprint or a child ticket can see why the work exists, why a date matters, what constraints apply and whether a source needs another look. If new work is needed, create it through Jira and preserve the connection.

**The release test** Give an engineer “Add external IDs to API responses.” Can they discover, without asking Product, that Client A needs automatic catalog matching, the API must be available January 8 for seven days of validation before January 15 onboarding, existing v1 consumers must keep working, and the linked requirement has been edited? Can they check what changed and take action without silently changing the original ticket?

### The problem

Product learns about customers, contractual dates, integration windows and tradeoffs through conversations, annual plans, roadmaps and documents. Those facts live across Confluence spaces, SharePoint, OneDrive and meetings. Engineers work from Jira. Even a well-written ticket may describe the change while omitting the decision behind it. Pasting the same paragraph into many tickets creates multiple copies that age independently. A list of document titles still requires readers to work out which source applies and why.

### Full product vision

Preface should be the shared place in Jira where a team can move from annual strategy to a customer outcome, from that outcome to a deadline, and from the deadline to the work affected. An engineer should also be able to start at a ticket and follow that path in reverse. Product should be able to correct a reason once and see that correction wherever the same entry applies. In the MVP, an authorized coding agent must retrieve the same facts, evidence and uncertainty before suggesting a change.

A useful future workspace can organize multiple customers, releases, planning horizons and external sources, suggest relevant evidence and show how decisions evolved. Keep Jira authoritative for delivery work and the source systems authoritative for their documents. Preface owns the team's explanation, its applicability and its review record. The MVP proves this relationship on one project before investing in broader discovery.

### Who does what

| Person | Job | Evidence of value |
|---|---|---|
| Engineer, primary | Pick up work, understand constraints and verify the latest source | Answers the release questions correctly from the issue and linked evidence |
| Product manager | Publish who needs something, why and by when | Enters a commitment once and sees both child tasks reflect it |
| Engineering lead | Record compatibility decisions and distinguish affected work | Sees the decision on related work without polluting an unrelated ticket |
| Reviewer | Assess an edited source and coordinate follow-up | Can inspect or leave the warning pending. Product initiates follow-up issue creation |
| Coding agent | Gather evidence for one authorized issue | Returns the same facts and limitations as a human with that access |

Product and lead describe contributors. In the demo, a project administrator acts in those roles. Product creates Jira work from Preface. Engineering reads the rationale from the board or ticket. Test with separate accounts. Project administrator is the demo proxy for Product: an engineer with that administrative permission receives the same controls. Ordinary Jira Create Issues permission alone does not grant the Preface action.

## 2. Release boundaries

| Priority | Scope | Release rule |
|---|---|---|
| **P0 · MVP** | Two Jira placements, five experiences, five entry types, explicit applicability, project and sprint views, source review, native issue creation, permission controls and tests | Required for the working demonstration |
| **P1 · next experiments** | One Teamwork Graph suggestion | Graph discovery is deferred. Caller-authorized coding-agent retrieval is P0 under the [AI amendment](PREFACE-AI-CONTEXT.md) |
| **Later** | Richer organization, single-board selection, permission-aware connectors, historical comparison, broader author roles and scale | Require evidence of need and technical validation |
| **Outside current direction** | Replacing Jira boards or Confluence, running a separate roadmap or capacity planner, autonomous ticket rewriting | No implementation mandate |

The MVP has one project navigation entry labeled **Preface** and one issue context panel. Entire project and Active sprints are scopes of the same workspace. Review and Add context are actions within it. No separate dashboard, replica Jira shell or injection into an individual board is required.

**Minimum useful organization** Separate objectives, priorities, decisions, dated commitments and knowledge. A source must have a readable label, reason and relationship to the work. Simple lists inside those groups are sufficient. A single undifferentiated link dump fails the product goal. A folder editor, customer directory and quarterly roadmap database are deferred.

## 3. Information model and authority

### P0-01 · One entry, multiple uses

A context entry is one short, attributable statement with an explanation. The same entry can apply to several issues. Never copy an inherited entry into each child. A future change to the shared entry must appear on the next successful load of every applicable view.

| Type | Question answered | Example |
|---|---|---|
| Objective | What outcome do we want and for whom? | Automate title matching so Client A stops reconciling titles manually |
| Commitment | What must happen by when, and why? | Release the API January 8 so the client has seven days to validate |
| Requirement | What capability or condition applies? | Supply external IDs for cross-catalog matching |
| Decision | Which choice constrains implementation? | Preserve v1 responses because existing consumers rely on them |
| Reference | Where is supporting material and why read it? | Rollout plan describing who validates the integration |

| Field | Rule |
|---|---|
| Identity and scope | Stable entry ID within the installation, environment and Jira project. Reject cross-project associations |
| Title and why it matters | Both required after trimming. Original limits 120 and 400 characters. Include customer or beneficiary in the title or reason when relevant |
| Type and status | Choose one supported type and Confirmed, Target or Proposed. Display status in text. Never render a target as a promise |
| Owner | Optional free-text contact, up to 80 characters in the starter. It is neither authenticated identity nor permission |
| Date | Optional valid calendar day in YYYY-MM-DD form. Preserve the day across time zones. A dated commitment's reason must explain the timing. Do not infer a deadline from a source edit |
| Applies to | Choose Project-wide, Linked to work (one or more deduplicated same-project keys or IDs), or No work linked yet. New unlinked entries appear only in Entire project until Product confirms a link. Existing entries without explicit scope retain their previous meaning: empty keys are project-wide and populated keys are linked |
| Source | Optional single same-site Confluence page ID or one external HTTPS reference. Reject both together, malformed IDs, embedded URL credentials and unsafe schemes. Allow no source for a manually authored statement |
| Review state | For a connected page store the reviewed version on the entry. Resolve current accessible metadata on load. Source availability and review state are independent of business status |
| Revision | Reject saves against an obsolete project revision and preserve the user's draft for recovery where possible |

A linked page is evidence. It does not automatically turn every sentence into a requirement. A confirmed reference does not confer confirmed status on related proposals. Do not synthesize owners, dates, customers or quotes from filenames.

### P0-02 · Resolve applicability consistently

First verify the caller, project, issue and referenced data. Then select entries using these rules in order. The same entry appears at most once per ticket.

| Match | Display | Example |
|---|---|---|
| Current issue explicitly linked | Direct | TITLE-102 is named on the requirement |
| Immediate parent explicitly linked | From TITLE-100 | The parent's release commitment also applies to TITLE-102 |
| Project-wide (including legacy empty keys) | Project background | The project objective is visible on all work |
| None of the above | Omit | Client B's requirement is absent from Client A's unrelated work |

Direct wins over a simultaneous parent match. Inheritance is exactly one hop. A subtask does not automatically inherit its grandparent epic. Use Jira's real parent relationship. Do not infer relevance from a similar title, shared sprint, document mention or arbitrary issue link. An unrelated ticket with only project background must still say it has no ticket-specific rationale.

**Origin** explains why the entry applies. **Source** identifies supporting evidence. Display both independently. A direct requirement may cite a Confluence page, while an inherited decision may cite a separate ADR. If two authorized statements conflict, preserve their origins and let a person resolve the conflict.

## 4. Five required experiences

The five filenames refer to the original PNGs in the repository's mockups directory. They are design references, not data fixtures. If an image is missing locally, proceed from these requirements and flag the visual gap. The host supplies Jira navigation and the ticket body. Render only the app's content.

### P0-03 · Entire project | mockups/01-project.png

**Question** What is this team trying to accomplish, for whom, and what have we promised?

- Show the scope switch, refresh and permitted Add context action. Lead with a confirmed project objective when one exists. Keep all other objectives discoverable. With no confirmed objective, show an honest empty or unconfirmed state.
- Show future priorities even when they have no active sprint work. Preserve planning labels in authored titles when available. Do not invent quarters, progress percentages or chronology.
- Put dated commitments in chronological order with the date, beneficiary, status and reason close together. Keep undated items discoverable. Distinguish past dates from verified completion.
- Show decisions with rationale and evidence. Never infer “recent” from array position. Group sources by existing meaningful information and label external references. The reader should understand what a source is for before opening it.
- Entry cards expose authorized work links and applicable actions. A new project offers a useful first step for an editor and an explanatory state for a reader.

### P0-04 · Active sprints | mockups/02-sprint.png

**Question** Why are we working on these tickets now?

- When open sprint work is available, open on current work by default. Keep Entire project one action away. The original query combines open sprints across the project. Call the aggregate **Active sprints**. Only show a named sprint or Jira sprint goal if actually fetched for that scope.
- Lead with the relevant outcome and any source warnings. For each visible work item show its key, summary, status, specific reason and a path to the ticket. Show relevant dates, decisions and supporting knowledge alongside the work.
- Include project background and entries that match visible work by direct or parent association. Exclude unrelated future plans from the sprint-specific content. A project objective cannot substitute for a missing ticket-specific reason.
- Distinguish no active work, data unavailable and partial results. On empty or failed initial load fall back to Entire project with an explanation. Offer refresh. Disclose a truncated result set before implying coverage. A failed sprint query must not erase the project workspace.

### P0-05 · Ticket context | mockups/03-ticket.png

**Question** What should I know before changing this ticket?

- In the narrow issue rail, show a source warning first when relevant, then the customer need, rationale, key dates, constraints, decisions and references. Keep the reason next to the date. Label direct, parent and project origins.
- Open authorized source and Jira links. Offer a return to Preface when a valid host route is known. A broken or fabricated link is unacceptable.
- Changing the parent or removing a link changes applicability on refresh. If nothing applies, explain how to request context. Do not expose irrelevant project entries in the issue response and merely hide them in React.

### P0-06 · Review source update | mockups/04-review.png

**Question** What was reviewed, what needs checking now, and what work might be affected?

| Event | Expected result |
|---|---|
| Attach or replace a readable Confluence page | Explain that saving establishes its current version as the shared baseline for this entry |
| Edit an unrelated field | Preserve the baseline |
| Reload with the same version | Show the version as reviewed. This does not certify the ticket's correctness |
| Reload with a different version, even a typo | Show “Source updated · Review needed” and reviewed/current versions on applicable surfaces |
| Missing baseline, denied access, missing page or failed request | Show an unavailable or unverified state without sensitive details. Never infer reviewed, clear a baseline or falsely establish one |
| Inspect | Show the source action, both versions and authorized linked work. Clearly distinguish explicit links from inherited matches. An epic link alone is not an exhaustive list of affected tickets |
| Cancel or leave | Keep the warning pending |
| Acknowledge | Re-read access and exact version. Reject a stale acknowledgment. Persist only that entry's shared baseline. Leave Jira issues and other entries unchanged |

P0 supports opening Confluence and inspecting history manually. Say “the page changed” until a person verifies the substance. Never display invented before/after text. A person may update Jira through Jira, create follow-up work through P0-08 or conclude no action is needed. Make the follow-up path clear from review, even if it returns to the originating card. Creating work does not acknowledge review. A new document version does not rewrite the authored explanation.

### P0-07 · Add, edit and remove context | mockups/05-add-context.png

**Question** Can Product explain a commitment once and apply it safely?

- Provide the fields in P0-01. Use context-sensitive guidance such as “Why does this date matter?” Show an example of valid issue keys and how to find a numeric page ID. Display scope before save, including inheritance and project-wide visibility.
- Resolve work and page permissions before saving. Invalid input keeps the draft and explains how to fix it. Never turn a failed association lookup into project-wide visibility.
- A successful save survives refresh. Editing updates the same entry. Confirm removal, identify what will disappear and leave linked Jira and Confluence content intact. Cancel changes nothing.
- An inline form is acceptable. Searchable work, owner and page selectors, link chips and a modal are design refinements. Free-text contacts, keys and numeric page IDs are acceptable for the MVP.

### P0-08 · Create Jira work from context

1. From an eligible entry, Product opens Jira's native create dialog with the correct project and a useful summary. Avoid copying restricted details into a more widely visible ticket.
2. Jira controls work type, required fields and create permissions. Cancelling the dialog before submission creates no work or association.
3. When Jira returns created work, identify it and ask the user to confirm the association. Verify each returned issue in the originating project. On confirmation convert an unlinked entry to directly linked work, or extend an already linked entry. Preserve existing associations and deduplicate.
4. If the entry is project-wide, leave it project-wide. The new same-project issue already receives it. Explain this instead of converting an empty association list into a single explicit key. A dedicated creation history is deferred.
5. Cancelling the association leaves the Jira issue intact. On indexing delay or save failure, report that Jira already created the issue and support retrying the link without creating a duplicate. Surface link limits before opening the dialog where applicable.

## 5. Interaction quality

Use restrained Jira-compatible styling, navy text, blue actions, a light lilac objective area, quiet green status treatments and amber review notices. Pair icons and color with words. Keep the mountain motif optional. Use example dates and IDs only in fixtures. Never reproduce screenshot chrome, hard-code metrics or use a mockup as a background.

Check keyboard navigation, focus visibility and return after closing, screen-reader labels, readable contrast, long titles, wrapping and narrow issue panels without horizontal scrolling. Provide loading, empty, denied, unavailable, partial, pending-save, stale-change, success and recoverable-error states. Prevent duplicate submits. Ensure the main action remains reachable at compact widths.

## 6. Permissions, privacy and resilience

### P0-09 · Enforce access at the resolver

| Caller or condition | Policy |
|---|---|
| No verified caller, wrong project or missing browse access | Deny. Never trust a project or role supplied by the browser |
| Project browser | Read authorized entries, inspect available evidence and open permitted Jira links. No context mutations |
| Project administrator with relevant access | Author, edit, remove, acknowledge and initiate the context-linked creation flow. Jira independently controls issue creation |
| Any explicitly linked issue is inaccessible | Hide the entire association record under the starter's conservative policy. Do not reveal restricted keys or silently broaden applicability |
| Confluence page unreadable | Use a generic unavailable state. Omit private title, rationale, owner, URL, version, excerpts and sensitive metadata from returned content |
| External HTTPS source | Only store a URL and user-authored project-safe text. Explain that the link is visible to authorized project readers and access to its destination is separate |
| Jira-only installation | Objectives, dates, decisions, associations, Jira creation and external references remain usable. Clearly explain unavailable Confluence checks |

Check the caller's rights to **both the existing and proposed** associations before every write, including removal and review. Recheck after loss of access. Failure must leave persisted state unchanged. Verify at the response level as well as the visible UI. Do not leak restricted details through logs, errors, new issue summaries or future agents. Treat document text as untrusted content.

### P0-10 · Reliability and demo limits

Use explicit refresh and load-time checks. No background sync is promised. A bad or deleted key must not break unaffected records. When a lookup is ambiguous, omit the affected entry safely and surface a generic recovery message. Preserve stored associations during temporary outages.

The original starter allows 25 entries per project, eight linked issues per entry and the first 50 sprint issues. These are prototype limits, not a product promise. If still present, disclose limits and test the boundary. Avoid silent truncation or destructive overwrites. A revision check handles obsolete edits. It does not establish transactional multi-writer safety. Demonstrate with one editor unless stronger guarantees have been verified. Resolve concurrency, scale and migration risks before wider rollout.

## 7. Engineering context for the existing repository

Inspect the current tree first. These details describe the archived starter only.

| Area | Starting point and constraint |
|---|---|
| Host | Forge manifest with jira:projectPage and jira:issueContext sharing a React Custom UI resource. Jira required, Confluence optional on the same site |
| Frontend | ui/src/main.jsx and style.css, Vite build to ui/dist. Existing bridge calls and Jira CreateIssueModal. A static browser preview cannot establish that Forge works |
| Backend | src/index.js resolver and src/rules.js validation, relationship and freshness rules. Reuse one authorized resolution path for consistent project, sprint and issue behavior |
| Storage | Forge KVS record per project under brief:<projectId> with revision and items. Keys, page and reviewed map to associations and review state. Preserve installed data and identity |
| External systems | Read Jira issue, parent, permissions and sprint search as the caller. Read Confluence metadata as the caller. No Microsoft token, external worker, model credentials or AWS backend needed |
| Tests | tests/context.test.cjs includes simulated services. Verify live integration separately. Confirm actual Jira modal results and permission behavior on the personal development site |

Do not rename machine identifiers for branding. Keep the existing Forge app ID, module keys, storage keys and installations. Do not globally replace “context”, which is both a domain term and an API identifier. Preserve the source stack unless a concrete limitation requires a change. Review added scopes with the owner and check current vendor documentation for integrations.

## 8. Deferred roadmap and promotion criteria

These are possible increments. None is silently added to P0.

| Horizon | Candidate | What would justify it |
|---|---|---|
| P1 discovery | One Teamwork Graph suggestion for a related page with evidence and human confirmation | A supported, permission-checked relationship finds useful knowledge that manual linking misses. Measure suggestion acceptance and false matches |
| Planning and organization | Customer groups, annual and quarterly strategy, milestones, folders, recent decisions, dependency views and true single-sprint/board selection | Teams repeatedly lose relevant context across clients, periods or parallel sprints despite the simpler grouping |
| Authoring and review | Product contributor role, owner directory, native pickers, source URL parsing, searchable work associations, review history, real side-by-side text comparison and affected-work expansion | Reduce measured authoring or comparison friction. Require authorized revisions, accurate attribution and visible uncertainty |
| External sources | SharePoint and OneDrive connectors, permission-aware discovery and change tracking | Demonstrated demand beyond links and a credible model for consent, access revocation, retention and stale data |
| Broader operation | Stable identifiers across moves, pagination, concurrent-write protection, recovery, auditing, accessibility review and operational monitoring | Required where applicable before broad production use. A successful demo does not establish production readiness |
| Automation | Notifications, scheduled checks, optional summaries or semantic change assistance | Users miss important changes despite explicit refresh. Prove usefulness and accuracy first. Retain human confirmation |

Defer custom search infrastructure, vector databases, graph traversal across arbitrary relationships, confidence scores, capacity forecasting, an AI dashboard, a Rovo chatbot and a standalone roadmap editor. Avoid speculative implementation scaffolding for these ideas. No automatic ticket rewriting, automatic commitment inference or silent source adoption.

### Illustrative agent response (see the AI amendment for the required contract)

Illustrative result for a permitted caller, not a working endpoint. Versions are sample fixture values. The agent should cite origins, flag the pending review and inspect authorized sources before implementing a disputed requirement.

```json
{
  "issue": "TITLE-102",
  "objective": "Automate catalog matching for Client A",
  "commitments": [
    {"date": "2027-01-08", "title": "API release", "reason": "Seven days for validation", "status": "Confirmed", "origin": "TITLE-100"},
    {"date": "2027-01-15", "title": "Client onboarding", "reason": "Begin automated imports", "status": "Confirmed", "origin": "TITLE-100"}
  ],
  "requirements": [
    {"title": "Support external IDs", "reason": "Match titles across catalogs", "origin": "Direct", "source": "12345"}
  ],
  "decisions": [
    {"title": "Preserve v1 responses", "origin": "TITLE-100"}
  ],
  "sources": [
    {"id": "12345", "reviewed_version": 11, "current_version": 12, "review_required": true}
  ]
}
```

A graph suggestion is a lead, not a confirmed link. Using a CLI, calling Jira's native create dialog or displaying JSON does not establish a Teamwork Graph or MCP integration. Verify each separately before advertising it.

## 9. Acceptance fixture and release tests

Use one isolated personal Jira Cloud project with fictional data. Reuse the existing fixture if present. Actual Jira keys and Confluence versions will differ. Do not recreate work just to match the screenshots.

| Fixture | Data |
|---|---|
| Project and sprint | Title Platform or existing Media Platform project. One active sprint with the three tasks below |
| Parent and children | Client A onboarding epic. Add external IDs and Validate API as children. Improve logging is unrelated |
| Project | Confirmed objective to automate catalog matching because Client A reconciles manually |
| Epic | January 8, 2027 API release and January 15 onboarding. Preserve v1 responses for existing consumers. Add an HTTPS rollout plan |
| Direct requirement | Attach Client A requirements to Add external IDs only. Source begins “External IDs are optional for Client A.” |
| Control | Include a future Client B target or proposal linked only to future work. It must remain distinguishable from Client A commitments |

Record each result with environment, tested revision, observed behavior and supporting evidence. Never mark a live test passed from screenshots or mocked APIs.

| ID | Exercise | Expected result |
|---|---|---|
| AT01 · 03, 09 | Open a clean project and Jira-only installation. Create, edit, reload and remove an objective and HTTPS reference | Empty guidance, durable changes, no dependency on sample IDs or Confluence |
| AT02 · 01, 03, 07 | Populate the fixture. Switch to Entire project | Strategy, future target, dated commitments, decisions, sources and status distinctions are readable |
| AT03 · 02, 04, 05 | Compare both siblings and logging. Change the epic reason once | Both children inherit the new reason. Only the first has the direct requirement. Logging has project background only |
| AT04 · 02, 05 | Link one entry to both parent and child. Test a grandchild and a moved child | Direct wins once. No accidental grandparent or old parent inheritance. Unrelated items absent in the response |
| AT05 · 04, 10 | Exercise one, two, empty, failed and truncated sprint queries | Correct scope labels, no fabricated goals, visible partial state, meaningful fallback and no unrelated future target |
| AT06 · 06 | Explicitly add Validate API to the requirement. Publish “External IDs are required for Client A.” Refresh | Warning appears in all applicable scopes. Both explicit tickets are identifiable. The original Jira description remains unchanged |
| AT07 · 06 | Cancel review, edit only the context owner, then publish again before acknowledging an older version | Pending review survives cancellation and unrelated edits. Stale acknowledgment fails. Review of the latest version persists for this entry only |
| AT08 · 06, 09 | Make a typo-only edit. Then revoke source access for a test reader | Neutral warning on edit. Restricted details absent after revocation. The stored baseline remains intact |
| AT09 · 08 | As Product, record an unlinked commitment. Cancel native creation, cancel association after creation, then create and confirm a direct link. As an engineer with Jira Create Issues and no project administration, inspect Preface from the active board and open the new ticket | Initially absent from sprint, ticket and agent results. No issue on native cancellation. Retained issue on canceled confirmation. After confirmation the engineer sees the reason and source on the ticket, with no Preface create control. No implicit review or duplicate creation |
| AT10 · 02, 08 | Create from a project-wide objective and inspect logging afterwards | Logging retains the objective. The new issue has the same background. Scope is unchanged |
| AT11 · 07, 09 | Attempt unauthorized mutations directly, including after permission loss, and try cross-project links | All rejected without mutation. Inspect raw responses for restricted metadata |
| AT12 · 01, 07, 10 | Try invalid dates, unsafe URLs, duplicate keys, a deleted key, obsolete revisions, maximum limits and delayed indexing | Clear recovery, no corruption or broadening of scope. Unaffected data remains usable |
| AT13 · 03–08 | Use keyboard only, long labels, narrow panel, slow requests and repeated clicks | All actions reachable. No obscured review button, inaccessible feedback or double saves |
| AT14 · 03–10 | Repeat the core path on a clean authorized installation using current judge instructions | No hard-coded tenant dependency. Document any unverified install, access or behavior |

The numbers after each test ID identify the P0 requirements it covers. AT01–AT13 cover the MVP. AT14 is the distribution readiness gate.

## 10. Evidence and success measures

**Hypothesis** Engineers can retrieve accurate business reasons and verify changing evidence faster when Product links them once inside Jira. The original research motivates the need. It does not establish that this design improves productivity.

- [Microsoft Research on developer information needs](https://www.microsoft.com/en-us/research/publication/information-needs-in-collocated-software-development-teams/) provides background on unanswered questions and waiting for information.
- [Industry case study on requirements and development](https://link.springer.com/article/10.1007/s10664-016-9491-z) informs the rationale for exposing purpose. Neither source validates these screens or the thresholds below.

**Exploratory pilot** Recruit three to five engineers. Prepare two comparable fictional projects, each with a client, an explained date, a constraint, a source revision and one unrelated ticket. Alternate which condition comes first. Use normal Jira plus reachable documents for one, Preface plus the same kinds of evidence for the other. Keep answer keys separate from participants.

Ask who benefits, what outcome matters, why the date is fixed, which constraint applies, where the evidence lives, what changed and which work needs checking. Include a typo-only edit to distinguish noticing an edit from understanding its meaning. Time from ticket open to a correct answer. Record wrong and unanswered questions separately, plus page switches and questions to colleagues. Have a contributor add and link a commitment from a ready brief.

| Measure | Exploratory target |
|---|---|
| Median time to correct answer | At least 30% lower than baseline, with no decline in accuracy |
| Material source edit | Every participant notices and correctly identifies the deliberate requirement change |
| Authoring effort | Under one minute to enter and associate one prepared commitment |
| Relevance and confidentiality | No unrelated client-specific facts or restricted source details in negative tests |

Report paired observations, sample size, failures and caveats. These are targets, not measured results. The pilot is optional for the hackathon. Permission failures block release regardless of pilot results.

## 11. Verification and Codegeist demonstration

1. Run `bun ci` with the repository’s supported Node version, then run the lint, typecheck, test and build scripts with Bun. Run authenticated Forge lint when available. Document actual outputs and failures. A passing build alone is insufficient.
2. Verify the development installation on a personal site when authorized. Test both placements, Jira-only behavior and same-site Confluence with an admin and a restricted viewer. Check real modal results, permissions and persistence after reload.
3. Demo the ambiguous ticket first. Reveal the inherited January 8 reason, contrast the unrelated task, edit the source, inspect the warning, create a follow-up and acknowledge the correct revision. End by reopening the ticket and showing what stayed unchanged.
4. Keep distribution separate from implementation. Before public submission verify [current competition rules](https://codegeist2026.devpost.com/rules), deadlines, category, video, setup instructions and install requirements. Test a clean authorized installation. Do not assume development data transfers. Keep credentials, proprietary data and speculative claims out of the demo.

Production deployment, sharing links, video publication and contest submission require explicit owner direction. No part of this document authorizes them.

## 12. Decisions and instructions for Codex

**Resolved from the earlier discussions** Preface is the visible name. Engineer-first access, one shared explanation, the five experiences and human-led source review are core. Agent access is P0. Graph discovery is deferred. SharePoint and OneDrive remain links in P0. Project scope plus an honest aggregate sprint view is the supported starting point.

**Proposed defaults where the original guidance was ambiguous** Keep lightweight typed knowledge groups instead of relying on a flat link list. Preserve global applicability when creating work. Make the follow-up action discoverable from review even when it reuses an existing action. Show evidence and a route to compare in Confluence until actual revision comparison exists. These choices preserve the core story without requiring new integrations. Retain more complete, working behavior already in the local repository.

**Open decisions for later** Which non-admin contributors may author or approve entries? Is one board or sprint selector necessary for teams with parallel sprints? Should customer and planning period become explicit fields? Is a review shared per entry sufficient across teams? Do not block the agreed MVP on these decisions.

### First task in VS Code

Read this file, AGENTS.md and the current repository. Inspect git status including uncommitted work, the manifest, implementation, tests, the [original brief](docs/history/ORIGINAL_PRD.md) when historical context is needed, and all five mockups. This document consolidates product scope. Use older files for details that do not conflict. Follow the owner's latest instructions and report consequential conflicts before changing direction.

Return a gap analysis first. Use one row per P0 requirement and separate rows for P1 and later features. Include requirement ID, status, file/function or test evidence, visible mismatch, next smallest fix and a verification method. Use **verified live**, **verified locally**, **implemented but unverified**, **partial**, **missing** or **deferred**. Do not count a future feature as a failed MVP requirement.

If asked to implement, preserve existing work. Start with one working path from the project through the child issue to source review. Reproduce defects with focused tests before fixes. Prioritize access and data loss, then relevance and safe creation, then fidelity and usability. Retest negative cases. Explain unfamiliar Forge concepts briefly. Use only personal test data. Never ask for tokens in chat. Do not rerun registration on a registered app. Do not restart the project from the archived starter.
