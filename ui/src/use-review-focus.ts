import { useLayoutEffect, useRef } from "react";

export function useReviewFocus(reviewId: string | null, busy: boolean, heading: React.RefObject<HTMLHeadingElement | null>, retry: React.RefObject<HTMLButtonElement | null>, failed: boolean) {
  const origin = useRef<string | null>(null);
  const movedFromHeading = useRef(false);

  useLayoutEffect(() => {
    if (reviewId) {
      origin.current = reviewId;
      movedFromHeading.current = false;
      return undefined;
    }
    if (!origin.current) return undefined;
    const active = document.activeElement;
    const lostFocus = active === document.body;

    if (failed) {
      if (lostFocus) retry.current?.focus();
      return undefined;
    }
    if (busy) {
      const interimHeading = heading.current;
      if (!interimHeading) return undefined;
      if (lostFocus) interimHeading.focus();
      function recordMove(event: FocusEvent) {
        if (event.target !== interimHeading) movedFromHeading.current = true;
      }
      document.addEventListener("focusin", recordMove);
      return () => document.removeEventListener("focusin", recordMove);
    }
    if (lostFocus || active === heading.current) {
      const warning = movedFromHeading.current ? null : document.getElementById("review-" + origin.current);
      if (warning instanceof HTMLButtonElement && !warning.disabled) warning.focus();
      else heading.current?.focus();
    }
    origin.current = null;
    return undefined;
  }, [reviewId, busy, heading, retry, failed]);
}
