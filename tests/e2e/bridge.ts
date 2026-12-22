Object.assign(window, { __bridge: {
  async callBridge(name: string, args: { payload?: unknown; url?: string; data?: { context?: Record<string, unknown>; onClose: (result: {payload: {issueId: string}[]}) => void } }) {
    const query = new URLSearchParams(location.search);
    const workspace = query.has("workspace");
    const engineer = workspace || query.has("engineer");
    if (name === "navigate") {
      const destination = document.getElementById("bridge-destination") ?? document.body.appendChild(Object.assign(document.createElement("output"), { id: "bridge-destination" }));
      destination.textContent = args.url ?? "";
      return null;
    }
    if (name === "openIssueCreateModal" && !engineer) {
      Object.assign(window, { __createdIssueContext: args });
      args.data?.onClose({ payload: [{ issueId: sessionStorage.getItem("createdIssueId") ?? "23" }] });
      return null;
    }
    if (name !== "invoke") throw new Error("Unexpected Forge bridge call: " + name);
    const response = await fetch(workspace ? "/workspace" : engineer ? "/engineer/" + encodeURIComponent(query.get("issue") ?? "23") : "/product", {
      method: "POST",
      body: JSON.stringify(args.payload),
    });
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  },
} });
