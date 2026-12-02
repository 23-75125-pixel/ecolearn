"use client";

import Link from "next/link";
import { useEffect } from "react";
import { CircleAlert, RotateCw } from "lucide-react";
import { buttonClasses } from "@/lib/ui/button-classes";
import { BORDER, ICON, ICON_INLINE, SUBTEXT, TITLE } from "@/lib/ui/styles";
import { cn } from "@/lib/utils/cn";

/**
 * What a person sees when a page fails to load (a slow or dropped connection,
 * a service that is briefly unavailable). They can retry without losing their
 * place, instead of landing on a bare error screen.
 */
export function ErrorPanel({
  error,
  reset,
  homeHref = "/",
  homeLabel = "Go to home",
}: {
  error: Error & { digest?: string };
  reset: () => void;
  homeHref?: string;
  homeLabel?: string;
}) {
  useEffect(() => {
    console.error("Page failed to load:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <div role="alert" className={cn("rounded-md p-6", BORDER)}>
        <CircleAlert aria-hidden="true" className={cn(ICON, "h-6 w-6")} />
        <h1 className={cn(TITLE, "mt-4 text-2xl")}>This page didn&apos;t load</h1>
        <p className={cn(SUBTEXT, "mt-2 leading-6")}>
          Your connection may be slow or interrupted, or the service is briefly unavailable. Nothing you did was lost.
          Please try again.
        </p>
        {error.digest && <p className={cn(SUBTEXT, "mt-3 text-xs")}>Reference: {error.digest}</p>}
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" onClick={reset} className={buttonClasses()}>
            <RotateCw aria-hidden="true" className={ICON_INLINE} />
            Try again
          </button>
          <Link href={homeHref} className={buttonClasses({ variant: "secondary" })}>
            {homeLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
