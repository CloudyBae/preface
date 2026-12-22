# Personal development installation

Exercise the two installed Jira placements against real issue permissions, versioned Confluence pages and Forge storage.

proof: observable
entry_point: Personal Jira project > Preface and Jira issue > Business context

## Sub-features

- Project page placement. module: jira:projectPage source: manifest.yml#context-home
- Issue context placement. module: jira:issueContext source: manifest.yml#context-ticket
- Native Jira creation. source: ui/src/create-jira-work.ts#createJiraWork

## How to get to it (user POV)

Use a personal development installation and the fictional [project example](../../../../FOR-REVIEWERS.md#try-it-in-jira). Record the build, date, environment, role and generated keys. Keep issue summaries and IDs synthetic. Use an ordinary second personal account with Browse and Create Issues but without Administer Projects. Before this engineer first opens Preface, complete the [initial consent check](live-agent.md#first-connection) in the external client. Keep the reader walkthrough pending until that observation.

Before the walkthrough, check the Product account in the project. If the page lists sprint work without **Add context**, inspect the account’s Administer Projects permission. Refresh Preface after correcting the role. Leave the engineer’s permissions unchanged.

## Driving it with Preface verification

Preconditions: Known registered development app, verified personal site, authorized identities, and an initially Jira-only installation. A placeholder ID cannot identify a deployment. Do not register, grant permissions or deploy as a side effect of verification.

Run `.agents/skills/verify-preface/verify.mts drive live-forge` for the local gate. Complete each applicable observation in the designated site. Record expected and observed outcomes, a sanitized before/after artifact and failed or blocked subcases separately.

Start the fresh project check with Jira alone. After checking editing and removal, record a commitment with **No work linked yet**, a date, a reason unique to Preface and a harmless HTTPS reference. Create an issue from that entry and confirm the link. Put it under the onboarding epic and in an active sprint. Save its key for the handoff. Keep the engineer out of Preface until the [client consent check](live-agent.md#first-connection) runs. Record anything that cannot be observed separately.

For the other checks, add the examples in the [reviewer walkthrough](../../../../FOR-REVIEWERS.md#try-it-in-jira). Include a second child for API validation and an unrelated logging task. Add a second commitment for January 15, a decision to preserve v1 responses and a rollout reference to the epic. Keep the page-backed requirement on the first child only until the changed-source check. Use the actual generated keys and page versions.

1. **AT01 Fresh project.** Before connecting Confluence, open an empty project as Product. Add an objective and HTTPS reference. Edit, reload and remove them. Confirm their absence on another read and that the external destination still exists. After the consent check, use an empty personal demo project for the reader observation. If that Jira-only fixture is unavailable, leave the reader observation open.
2. **AT02 Entire project.** Populate the fixture, including a future target, undated commitment and all five types. Verify the objective, dated items in chronological order with reasons, explicit statuses, decisions and source destinations. Check that future unlinked work stays discoverable here.
3. **AT03 Sibling scopes.** Open both children and unrelated logging work. Only the first child has the directly linked requirement. Both inherit commitments and decision. Edit the epic reason centrally and reload both. Logging retains project background alone.
4. **AT04 Parent changes.** Link one entry to both child and parent. Verify one direct match, no grandparent match on a subtask, then move a child to an unrelated parent. Refresh and check the former parent's facts disappear.
5. **AT05 Sprint scope.** Compare one and two active sprints, then none. Confirm scope label, reasons, work links, partial-result disclosure and empty fallback. Exercise failed and truncated responses in the local fixture where tenant conditions cannot be reproduced. Record those hosted variants as unrun.
6. **AT06 Changed source.** Link both children explicitly. Capture Jira descriptions and the reviewed version. Publish the changed requirement and refresh project, sprint and issue views. Record the neutral warning and both affected work links. Re-read Jira descriptions.
7. **AT07 Review.** Cancel review, edit only the owner and reopen. The warning must persist. Publish another version while the old acknowledgment is open. Verify the stale submission fails, then acknowledge the latest. Reload as another reader. Confirm other entries keep their prior baselines.
8. **AT08 Revocation.** Make a typo-only edit. Check the neutral warning, then revoke the reader's page access. Inspect their raw response for disclosure of private title, rationale, URL, owner or version. Restore access and verify the pending baseline survived.
9. **AT09 Creation and handoff.** After the consent check, use the first confirmed issue key. Record the engineer’s path from the active board through Preface to that issue. Check the direct reason, date and source. Neither Preface view should offer authoring. A direct association attempt must fail without changing the entry or revision.

   Use separate unlinked commitments for the cancellation and retry checks. Verify they are absent from sprint and ticket results. Record external results separately. Cancel native creation and check Jira’s issue list. Complete creation in the intended project, cancel association and verify the issue remains unlinked. After a recoverable failure, retry association on the existing issue and compare Jira issue counts. Keep the original handoff key and first-use evidence unchanged.
10. **AT10 Project scope.** Repeat creation from a project-wide objective. Inspect both new and unrelated issues and confirm the objective remains project background.
11. **AT11 Authorization.** On the authorized fixture, attempt save, link, review and removal as reader. Repeat as Product after loss of access to an existing association. Attempt a link to another project. Compare stored data via authorized before/after reads. Inspect restricted responses for keys, metadata and hidden counts.
12. **AT12 Reliability.** Try unsafe or dual sources, malformed and impossible dates, duplicate and deleted keys, stale revision, delayed indexing, and one below/at/above each applicable limit (25 entries, eight links, first 50 sprint issues). Check draft recovery, scope, partial labels and unaffected data after refresh.
13. **AT13 Interaction.** Navigate all five experiences using keyboard alone. Repeat in a narrow issue rail with a long title. Delay a request, refresh after an error and repeat a save or confirmation click. Check focus, visible feedback, reachable controls and a single mutation.
14. **AT14 Installation.** Repeat the judge instructions in a clean authorized personal development installation using freshly generated keys. Record installation identity, build and outstanding differences. A development run leaves any production-only readiness requirement unverified.

## Gotchas

Leave inaccessible scenarios open. Record fictional data created and revert temporary permission changes on the personal fixture. Keep evidence free of tokens, headers and private content.
