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
    if (failed) {
      retry.current?.focus();
      origin.current = null;
      fallback.current = null;
      return;
    }
    const target = document.getElementById("review-" + origin.current);
    if (busy) {
      heading.current?.focus();
      fallback.current = heading.current;
      return;
    }
    if (!(target instanceof HTMLButtonElement) || target.disabled) {
      if (!fallback.current || document.activeElement === fallback.current) heading.current?.focus();
      origin.current = null;
      fallback.current = null;
      return;
    }
    if (!fallback.current || document.activeElement === fallback.current) target.focus();
    origin.current = null;
    fallback.current = null;
  }, [reviewId, busy, heading, retry, failed]);
}
