Object.assign(window, { __bridge: {
  async callBridge(name: string, args: { payload?: unknown; url?: string; data?: { context?: Record<string, unknown>; onClose: (result: {payload: {issueId: string}[]}) => void } }) {
    if (name === "navigate") {
      history.pushState({}, "", args.url);
      return null;
    }
    const params = new URLSearchParams(location.search);
    const workspace = params.has("workspace");
    const engineer = params.has("engineer");
    const issue = params.get("issue") ?? (engineer ? "23" : null);
    if (name === "openIssueCreateModal") {
      Object.assign(window, { __createdIssueContext: args });
      const payload = sessionStorage.getItem("cancelNextIssue") ? [] : [{ issueId: "23" }];
      sessionStorage.removeItem("cancelNextIssue");
      const creations = JSON.parse(sessionStorage.getItem("jiraResults") ?? "[]");
      sessionStorage.setItem("jiraResults", JSON.stringify([...creations, payload.map(createdIssue => createdIssue.issueId)]));
      args.data?.onClose({ payload });
      return null;
    }
    if (name !== "invoke") throw new Error("Unexpected Forge bridge call: " + name);
    const issueRoute = engineer ? "/engineer/" : "/product/";
    const path = workspace ? "/workspace" : issue ? issueRoute + encodeURIComponent(issue) : "/product";
    const response = await fetch(path, {
      method: "POST",
      body: JSON.stringify(args.payload),
    });
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  },
} });
