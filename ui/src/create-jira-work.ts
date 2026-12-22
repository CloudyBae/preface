import { CreateIssueModal } from "@forge/jira-bridge";

export function createJiraWork(projectId: string, summary: string, onClose: (issueIds: string[]) => void) {
  return new CreateIssueModal({
    context: { projectId, summary },
    onClose: (result) => {
      const ids = (result?.payload ?? []).map((issue) => String(issue.issueId));
      onClose([...new Set(ids)]);
    },
  }).open();
}
