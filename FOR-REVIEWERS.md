# Try Preface

Use the installation link in the Devpost testing instructions. A site administrator can install the production app on a test site. Each installation starts empty, so use the keys and page ID that your site assigns.

## Install on a test site

1. As a site admin, open the link, select your Jira Cloud site and review the requested access. Install Preface for Jira. Include Confluence on the same site to try source review. Jira alone supports the project, issue and issue-creation flows.
2. Use a Jira software project. A Scrum project with an active sprint lets you see the sprint view. For the Product steps, use a person with **Browse Projects**, **Administer Projects** and **Create Issues** in that project.
3. Open **Preface** from the project's navigation or **More**. If **+ Add context** is missing, check **Administer Projects** on this project. For the engineer view, a second user with project and issue access can read the context without project administration.

## Try it in Jira

Create a fictional epic called **Client A onboarding**, with **Add external IDs** and **Validate API** as direct children. If using a sprint, add both children to it and start it.

In **Preface → Entire project**, choose **+ Add context** for each row. Enter the title and **Why it matters**, leave **Status** set to **Confirmed**, and select the indicated **Applies to** option. Choose **Save context**.

| Type and title | Why it matters | Applies to |
| --- | --- | --- |
| Objective · Automate title matching | Client A matches incoming titles by hand. | Entire project |
| Commitment · Release the external ID API | Client A needs seven days to validate imports before January 15. | Specific Jira work → epic key. Set **Relevant date** to January 8, 2027. |
| Decision · Keep v1 responses compatible | Existing integrations rely on the current response shape. | Specific Jira work → epic key |
| Requirement · Accept external IDs on import | Client A needs to reconcile its catalog. Records without IDs are currently allowed. | Specific Jira work → **Add external IDs** key only |

The **Entire project** filter changes what you see. The form's **Applies to** field controls where an entry appears. **No work linked yet** keeps it in the project view until Product links it.

![Product view of the example project with two milestones and the import requirement](docs/images/project.png)

Open **Active sprints** or go straight to the child issue. In the issue's **Apps → Preface** panel, expand **Why this matters**. Refresh after edits.

- Both children inherit the January 8 commitment and compatibility decision from the epic.
- Only **Add external IDs** has the direct requirement.
- An unrelated ticket gets the project objective alone.

## Create work from a commitment

Add a second commitment with **No work linked yet**. Choose **Create Jira issue** on it, complete Jira's own dialog, then choose **Confirm link** in Preface. Check the new issue for its direct reason. Canceling confirmation leaves the issue in Jira. Retry a failed link on that issue to avoid creating a duplicate.

## Check a changed source

Publish a Confluence page on the same site saying external IDs are optional. Edit the requirement in Preface, enter the numeric page ID after `/pages/` in the full URL and save. The current page version becomes the baseline.

Publish a revision saying IDs are required. Refresh Preface and choose **Review**. Compare the two versions in Confluence. A version change alone cannot tell you whether the business rule changed. Leave the review open for the agent check.

## Ask a coding agent

Follow [Connect a coding agent](docs/development.md#connect-a-coding-agent) with the endpoint in the private testing instructions. In a new chat, replace `TITLE-2` with the key Jira assigned to **Add external IDs**.

> Plan the implementation of TITLE-2. Use Preface for its business context, list constraints and flag any decisions that need confirmation.

Inspect the tool invocation. The result should include the direct requirement, the inherited commitment and decision, and the project objective. If you changed the page, look for `review_needed`. A useful plan protects v1 compatibility and asks whether missing IDs are still allowed.

## Try the Rovo skill

While the review is pending, use a Rovo agent with the [Understand Jira work](skills/understand-jira-work/SKILL.md) skill enabled. Where available, open a draft agent in [Studio](https://support.atlassian.com/studio/docs/add-skills-to-rovo-agents/) and use **Skills → Add skills** to select Preface’s skill. You can test the draft without publishing it. Replace `TITLE-2` with the key for **Add external IDs**.

> Why does TITLE-2 matter, what must stay compatible, and what should I confirm before implementing it?

[Rovo selects skills by description](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-skill/). Check the activity for the skill and its **Get work context** call. Look for the ticket’s direct requirement, the inherited compatibility decision and a question about whether imports without IDs should still succeed. If you see only an answer, skill selection remains unconfirmed.

## Finish the review

Back in Preface, Product can update the requirement and mark the checked version reviewed. Refresh the issue. The warning clears for that entry without rewriting the Jira description.

[App behavior and limits](docs/architecture.md) · [Privacy notice](docs/privacy.md)
