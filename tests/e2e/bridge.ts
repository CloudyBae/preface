Object.assign(window, { __bridge: {
  async callBridge(name: string, args: { payload?: unknown; url?: string; data?: { onClose: (result: {payload: {issueId: string}[]}) => void } }) {
    const engineer = location.search === "?engineer";
    if (name === "navigate") {
      const destination = document.getElementById("bridge-destination") ?? document.body.appendChild(Object.assign(document.createElement("output"), { id: "bridge-destination" }));
      destination.textContent = args.url ?? "";
      if (args.url?.startsWith("/")) history.pushState({}, "", args.url);
      return null;
    }
    if (name === "openIssueCreateModal" && !engineer) {
      args.data?.onClose({ payload: [{ issueId: "23" }] });
      return null;
    }
    if (name !== "invoke") throw new Error("Unexpected Forge bridge call: " + name);
    const response = await fetch(engineer ? "/engineer" : "/product", {
      method: "POST",
      body: JSON.stringify(args.payload),
    });
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  },
} });
