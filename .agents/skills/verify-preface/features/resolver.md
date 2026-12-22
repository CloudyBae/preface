# Workspace reads and mutations

An authorized caller retrieves only applicable information. An authorized Product editor can save, associate, review and remove entries.

proof: observable
entry_point: Jira project page or issue panel invoking workspace

## Sub-features

- Validate and normalize authored items. source: src/rules.ts#clean
- Read the issue as the caller, verify its project and take the immediate parent from Jira. source: src/index.ts#resolveWorkContext
- After loading stored entries, check every applicable issue link for visibility. source: src/index.ts#execute
- Determine direct, parent or project relevance. source: src/rules.ts#relation
- Compare reviewed and current versions only when both are valid. A missing baseline cannot confirm a change. source: src/rules.ts#freshness
- Separate failed page reads from denied access and omit protected details in both cases. source: src/index.ts#source
- Keep entries whose links all appear on a valid first page, mark the search partial and withhold entries with any unverified link. Reject malformed responses. source: src/index.ts#execute
- Compare 49, 50 and 51 issues, with and without continuation. Reject inconsistent page markers. source: src/index.ts#hasMoreIssues
- Reject unusable sprint rows before displaying a task or its Jira link. source: src/index.ts#sprintIssue
- Distinguish an empty sprint from a failed search while preserving project context. source: src/index.ts#execute
- Load, save, link, remove and review as the caller. source: src/index.ts#execute
- Reject missing or malformed issue keys and project IDs before linking work or changing stored context. source: src/index.ts#resolveWorkContext

## How to get to it (user POV)

Open either placement to load. From Entire project, change an entry, confirm an issue link or review a changed source. Refresh from an engineer panel to read the result.

## Driving it with Preface verification

Preconditions: Node 24 and installed repository dependencies.

Run `.agents/skills/verify-preface/verify.mts drive resolver`. Inspect which assertions passed and the simulated caller and data conditions. Compare accepted changes with later reads and denied mutations with the prior state.

In the resolver drive log, check the results for malformed Jira permissions, denied engineer writes, lost access to an existing issue or page, and a link to another project. Include a missing key, an invalid string and an array containing a valid key. Try a valid key with a project ID inside an array on both a new link and an existing one. Neither should authorize a write. Retest with the correct project ID as a string and as a number. Return a different numeric issue ID in the same project, then omit the ID entirely for a numeric request. Check that a lookup cannot attach the wrong issue, confirm its link or open its context. A changed key with the same numeric ID should still work. The tests inspect each refusal for protected values and check that no storage write occurred. They also compare the entries and revision before and after each request.

Try a 401-character reason, a ninth readable issue and a 26th entry. Compare the entire saved state and revision after rejection. Editing at the limit must still work. Remove the keys from a linked edit without specifying project scope. The reason must stay off unrelated tickets until Product explicitly selects the whole project.

## Gotchas

Synthetic provider responses establish behavior for those inputs. Verify actual Jira Browse/Create/Administer permissions, visibility changes, Confluence consent and installation isolation in personal environments.
