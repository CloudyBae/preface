import React, { type ReactNode, useCallback } from "react";
import { router } from "@forge/bridge";

export function Link({ url, children }: { url: string; children: ReactNode }) {
  const openLink = useCallback(() => url.startsWith("/") ? router.navigate(url) : router.open(url), [url]);
  return (
    <button className="link" onClick={openLink}>
      {children} ↗
    </button>
  );
}
export function Ticket({ k }: { k: string }) {
  return <Link url={"/browse/" + k}>{k}</Link>;
}
