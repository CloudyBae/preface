# Preface privacy notice

Effective December 22, 2026 · Published by CloudyBae

## What Preface stores

Preface stores context entered by project administrators in Atlassian Forge storage. Entries can include a title, reason, owner name, date, status, Jira issue keys, a source URL or Confluence page ID and a reviewed version. Owner names and free text can contain personal data. Enter only information appropriate for the project. Use fictional data for evaluation.

## How Preface uses access

Preface uses the signed-in user's identity during requests to check access. It reads Jira project permissions and issue information, and checks same-site Confluence page titles and versions as that user. Preface does not save caller account IDs, user profiles or Confluence page bodies in its app storage.

People who can read an entry can see any external HTTPS URL on it. The destination decides who can open the content. Avoid secret or private access links.

An administrator can enable **Get work context** for external MCP clients. When a user authorizes a client and it requests an issue, Preface returns the structured context that user can read. This may include owner names, reasons, dates and source details. The external client's data practices apply to the information it receives.

## Correction and removal

Ask a project administrator to edit or remove a saved entry. Removing it leaves Jira issues and Confluence pages in place. Issues created through Jira's native dialog remain in Jira independently of Preface.

Atlassian manages [Forge storage retention and recovery after uninstall](https://developer.atlassian.com/platform/forge/runtime-reference/storage-api/#data-recovery-for-apps-with-hosted-storage).

## Contact

For general support or privacy questions, use [Preface issues](https://github.com/CloudyBae/preface/issues). Issues are public. Leave out personal information, credentials and private project content. For questions involving specific records, contact your site administrator privately.
