Object.assign(window, { __bridge: {
  async callBridge(name: string, args: { payload?: unknown; url?: string; data?: { context?: Record<string, unknown>; onClose: (result: {payload: {issueId: string}[]}) => void } }) {
    if (name === "navigate") {
      history.pushState({}, "", args.url);
      return null;
    }
    const workspace = new URLSearchParams(location.search).has("workspace");
    const engineer = location.search.startsWith("?engineer");
    if (name === "openIssueCreateModal" && !engineer) {
      Object.assign(window, { __createdIssueContext: args });
      args.data?.onClose({ payload: [{ issueId: "23" }] });
      return null;
    }
    if (name !== "invoke") throw new Error("Unexpected Forge bridge call: " + name);
    const response = await fetch(workspace ? "/workspace" : engineer ? "/engineer/" + encodeURIComponent(new URLSearchParams(location.search).get("issue") ?? "23") : "/product", {
      method: "POST",
      body: JSON.stringify(args.payload),
    });
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  },
} });
