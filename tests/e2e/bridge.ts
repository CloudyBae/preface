Object.assign(window, { __bridge: {
  async callBridge(name: string, args: { payload?: unknown; url?: string; data?: { onClose: (result: {payload: {issueId: string}[]}) => void } }) {
    const query = new URLSearchParams(location.search);
    const workspace = query.has("workspace");
    const engineer = workspace || query.has("engineer");
    if (name === "navigate") {
      const destination = document.getElementById("bridge-destination") ?? document.body.appendChild(Object.assign(document.createElement("output"), { id: "bridge-destination" }));
      destination.textContent = args.url ?? "";
      return null;
    }
    const issue = query.get("issue") ?? (engineer ? "23" : null);
    if (name === "openIssueCreateModal") {
      Object.assign(window, { __createdIssueContext: args });
      const payload = sessionStorage.getItem("cancelNextIssue") ? [] : [{ issueId: sessionStorage.getItem("createdIssueId") ?? "23" }];
      sessionStorage.removeItem("cancelNextIssue");
      const creations = JSON.parse(sessionStorage.getItem("jiraResults") ?? "[]");
      sessionStorage.setItem("jiraResults", JSON.stringify([...creations, payload.map(createdIssue => createdIssue.issueId)]));
      if (sessionStorage.getItem("holdIssueResult")) {
        await new Promise<void>(resolve => window.addEventListener("deliverIssue", () => resolve(), { once: true }));
      }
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
