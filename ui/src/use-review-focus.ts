import { useEffect, useRef } from "react";

export function useReviewFocus(reviewId: string | null, busy: boolean, heading: React.RefObject<HTMLHeadingElement | null>, retry: React.RefObject<HTMLButtonElement | null>, failed: boolean) {
  const origin = useRef<string | null>(null);
  const fallback = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (reviewId) {
      origin.current = reviewId;
      fallback.current = null;
      return;
    }
    if (!origin.current) return;
    const active = document.activeElement;
    const lostFocus = active === document.body;
    const canRestore = lostFocus || active === fallback.current;

    if (failed) {
      if (canRestore) retry.current?.focus();
      return;
    }
    if (busy) {
      if (lostFocus && heading.current) {
        fallback.current = heading.current;
        heading.current.focus();
      }
      return;
    }
    if (canRestore) {
      const target = document.getElementById("review-" + origin.current);
      if (target instanceof HTMLButtonElement && !target.disabled) target.focus();
      else heading.current?.focus();
    }
    origin.current = null;
    fallback.current = null;
  }, [reviewId, busy, heading, retry, failed]);
}
