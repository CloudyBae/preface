import { invoke } from "@forge/bridge";
import type { Workspace } from "../../src/index.ts";

interface ResolverError {
  error: string;
  retryLink?: boolean;
  accessRefused?: boolean;
}
type ChangeResult = { saved: true } | { error: string; retryLink?: boolean; discardWorkspace?: boolean };

function isPublicError(result: Partial<ResolverError>) {
  if (typeof result.error !== "string" || !result.error.trim()) return false;
  const fields = Object.keys(result).length;
  return fields === 1 || (fields === 2 && (result.accessRefused === true || typeof result.retryLink === "boolean"));
}

async function workspaceRequest(payload: Record<string, unknown>) {
  try {
    const response = await invoke<Workspace | ResolverError | { saved: boolean }>("workspace", payload);
    const result = "body" in response ? response.body : response;
    if (!result || typeof result !== "object" || Array.isArray(result) || ("error" in result && !isPublicError(result))) {
      throw new Error("Invalid workspace response.");
    }
    return result;
  } catch {
    throw new Error("Preface could not confirm the request. Check access and try again.");
  }
}

async function changeWorkspace(payload: Record<string, unknown>): Promise<ChangeResult> {
  try {
    const result = await workspaceRequest(payload);
    if ("error" in result && typeof result.error === "string") {
      return {
        error: result.error,
        retryLink: result.retryLink,
        discardWorkspace: "accessRefused" in result && result.accessRefused === true && payload.action !== "linkCreated",
      };
    }
    if ("saved" in result && result.saved === true) {
      return { saved: true };
    }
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
    if ("items" in result && Array.isArray(result.items) && Array.isArray(result.sprint)) {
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
