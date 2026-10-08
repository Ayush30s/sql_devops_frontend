"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Goes back the way you came. The home page has nothing to go back to, and a tab opened
 * straight onto a deep link has no history either — then it goes home instead.
 */
export function BackButton() {
  const router = useRouter();
  const pathname = usePathname();
  const [canGoBack, setCanGoBack] = useState(false);

  useEffect(() => {
    setCanGoBack(window.history.length > 1);
  }, [pathname]);

  if (pathname === "/") return null;

  return (
    <button
      type="button"
      onClick={() => (canGoBack ? router.back() : router.push("/"))}
      className="chrome inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm text-ink-soft hover:border-border-strong hover:text-ink"
    >
      <span aria-hidden="true">←</span>
      Back
    </button>
  );
}
