import { invoke } from "@forge/bridge";
import { decodeWorkspaceResponse, type MutationAction, type Workspace } from "./workspace-response.mts";

type ChangeResult = { saved: true } | { error: string; retryLink?: boolean; discardWorkspace?: boolean };
type ChangeRequest = Record<string, unknown> & { action: MutationAction };

async function workspaceRequest(payload: ChangeRequest | { action: "load" }) {
  try {
    const response = await invoke<unknown>("workspace", payload);
    const result = decodeWorkspaceResponse(response, payload.action);
    if (!result) throw new Error("Invalid workspace response.");
    return result;
  } catch {
    throw new Error("Preface could not confirm the request. Check access and try again.");
  }
}

async function changeWorkspace(payload: ChangeRequest): Promise<ChangeResult> {
  try {
    const result = await workspaceRequest(payload);
    if ("error" in result) {
      return {
        error: result.error,
        retryLink: result.retryLink,
        discardWorkspace: result.accessRefused === true && payload.action !== "linkCreated",
      };
    }
    if ("saved" in result) return result;
    throw new Error("Unexpected response from Preface.");
  } catch (error) {
    if (payload.action === "linkCreated") {
      throw error;
    }
    return {
      error: "The change could not be confirmed. Use Retry to check access and current state.",
      discardWorkspace: true,
    };
  }
}

async function loadWorkspace(recheckingReview: boolean): Promise<Workspace> {
  try {
    const result = await workspaceRequest({ action: "load" });
    if ("items" in result) {
      return result;
    }
    throw new Error("error" in result ? result.error : "Unexpected response from Preface.");
  } catch (error) {
    if (!recheckingReview) {
      throw error;
    }
    throw new Error("Review access could not be rechecked. Use Retry to check again.", { cause: error });
  }
}

export { changeWorkspace, loadWorkspace };
