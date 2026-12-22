import React, { type FocusEvent, type ReactNode, useCallback, useLayoutEffect, useRef } from "react";
import type { WorkScope } from "../../src/shared/work-scope.ts";

interface Review {
  id: string;
  title: string;
  reviewed?: number;
  source: { title: string; version: number };
  keys: string[];
  matches: string[];
  workScope?: WorkScope;
}

export function SourceReview({ review, children, admin, busy, renderTicket, onOpen, onRefresh, onBack, onReview, onCreate }: {
  review: Review;
  children: ReactNode;
  admin: boolean;
  busy: boolean;
  renderTicket: (key: string) => ReactNode;
  onOpen: () => void;
  onRefresh: () => void;
  onBack: () => void;
  onReview: () => void;
  onCreate: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);
  const rememberFocus = useCallback((event: FocusEvent<HTMLElement>) => {
    lastFocused.current = event.target;
  }, []);
  useLayoutEffect(() => {
    const previous = lastFocused.current;
    const active = document.activeElement;
    if (!previous || ((active === document.body || active === previous) &&
      (!previous.isConnected || previous.matches(":disabled")))) {
      heading.current?.focus();
    }
  });
  const inherited = review.keys.length ? review.matches.filter(key => !review.keys.includes(key)) : [];
  return (
    <main className="form" onFocusCapture={rememberFocus}>
      <h2 ref={heading} tabIndex={-1}>Review source update</h2>
      <h3>{review.title}</h3>
      <p className="notice">Reviewed v{review.reviewed} → current v{review.source.version}</p>
      <p>Open the page history and compare these versions. A page edit may leave the requirement unchanged.</p>
      <button onClick={onOpen}>Open Confluence ↗</button>
      <section aria-labelledby="explicit-work">
        <h3 id="explicit-work">Explicit links</h3>
        {review.keys.length ? review.keys.map(k => <React.Fragment key={k}>{renderTicket(k)}</React.Fragment>) : review.workScope === "unlinked" ? "No work linked yet" : "Entire project"}
      </section>
      {inherited.length > 0 && (
        <section aria-labelledby="inherited-work">
          <h3 id="inherited-work">Inherited matches in this view</h3>
          {inherited.map(k => <React.Fragment key={k}>{renderTicket(k)}</React.Fragment>)}
        </section>
      )}
      {review.keys.length > 0 && <p>Other tickets may also inherit this context.</p>}
      <p>Marking this context item reviewed applies to everyone. It leaves Jira tickets unchanged.</p>
      {children}
      {admin && <button disabled={busy || review.keys.length >= 8} onClick={onCreate}>Create Jira issue</button>}
      {admin && review.keys.length >= 8 && <small>All eight issue links are in use.</small>}
      {admin && <button className="primary" disabled={busy} onClick={onReview}>Mark v{review.source.version} reviewed</button>}
      <button disabled={busy} onClick={onRefresh}>Refresh</button>
      <button onClick={onBack}>Back</button>
    </main>
  );
}
