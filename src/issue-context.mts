export type SourceStatus = "complete" | "partial";
export type PageReadResult =
  | { kind: "ok"; title: string; version: number }
  | { kind: "denied" }
  | { kind: "unavailable" };

export function rejectedPageRead(status: number): PageReadResult {
  return status === 408 || status === 429 || status >= 500
    ? { kind: "unavailable" }
    : { kind: "denied" };
}

export function successfulPageRead(value: unknown): PageReadResult {
  if (
    typeof value !== "object" ||
    value === null ||
    !("title" in value) ||
    typeof value.title !== "string" ||
    !("version" in value) ||
    typeof value.version !== "object" ||
    value.version === null ||
    !("number" in value.version) ||
    typeof value.version.number !== "number" ||
    !Number.isInteger(value.version.number)
  )
    return { kind: "unavailable" };
  return { kind: "ok", title: value.title, version: value.version.number };
}

export function sourceStatus(
  pageIds: readonly string[],
  sources: ReadonlyMap<string, PageReadResult>,
): SourceStatus {
  return pageIds.some((pageId) => sources.get(pageId)?.kind === "unavailable")
    ? "partial"
    : "complete";
}
