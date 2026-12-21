Object.assign(window, { __bridge: {
  async callBridge(name: string, args: { payload: unknown; data: { onClose: (result: {payload: {issueId: string}[]}) => void } }) {
    const engineer = location.search.startsWith("?engineer");
    if (name === "openIssueCreateModal" && !engineer) {
      args.data.onClose({ payload: [{ issueId: "23" }] });
      return null;
    }
    if (name !== "invoke") throw new Error("Unexpected Forge bridge call: " + name);
    const response = await fetch(engineer ? "/engineer/" + encodeURIComponent(new URLSearchParams(location.search).get("issue") ?? "23") : "/product", {
      method: "POST",
      body: JSON.stringify(args.payload),
    });
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  },
} });
