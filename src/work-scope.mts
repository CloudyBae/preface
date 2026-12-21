export type WorkScope = "project" | "linked" | "unlinked";

type WorkItem = {
  keys?: string[];
  workScope?: WorkScope;
};

export function workScopeOf(item: WorkItem): WorkScope {
  if (item.workScope) return item.workScope;
  return item.keys?.length ? "linked" : "project";
}
