# Workspace reads and mutations

An authorized caller retrieves only applicable information. An authorized Product editor can save, associate, review and remove entries.

proof: observable
entry_point: Jira project page or issue panel invoking workspace

## Sub-features

- Validate and normalize authored items. source: src/rules.js#clean
- Determine direct, parent or project relevance. source: src/rules.js#relation
- Compare reviewed and current versions. source: src/rules.js#freshness
- Load, save, link, remove and review as the caller. source: src/index.js#execute

## How to get to it (user POV)

Open either placement to load. From Entire project, change an entry, confirm an issue link or review a changed source. Refresh from an engineer panel to read the result.

## Driving it with Preface verification

Preconditions: Node 24 and installed repository dependencies.

Run `.agents/skills/verify-preface/verify.mjs drive resolver`. Inspect which assertions passed and the simulated caller and data conditions. Compare accepted changes with later reads and denied mutations with the prior state.

## Gotchas

Synthetic provider responses establish behavior for those inputs. Verify actual Jira Browse/Create/Administer permissions, visibility changes, Confluence consent and installation isolation in personal environments.
