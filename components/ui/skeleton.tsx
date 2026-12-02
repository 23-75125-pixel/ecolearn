import { cn } from "@/lib/utils/cn";
import { BORDER } from "@/lib/ui/styles";
import { BrandLogo } from "@/components/brand/brand-logo";
import { LoaderCircle } from "lucide-react";

/** A pulsing placeholder block shown while content loads. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-md bg-zinc-200/70 dark:bg-zinc-800/70", className)} />;
}

/**
 * The loading screen of a dashboard-style page: a heading and a few cards.
 * It appears immediately on a slow connection, so the page never looks frozen.
 */
export function PageSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <span className="sr-only">Loading…</span>
      <div className="mb-8 flex items-center gap-3 text-brand-600 dark:text-brand-400">
        <BrandLogo />
        <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
      </div>
      <Skeleton className="h-8 w-64 max-w-full" />
      <Skeleton className="mt-3 h-4 w-48 max-w-full" />
      <div className="mt-8 grid gap-6">
        {Array.from({ length: cards }, (_, index) => (
          <div key={index} className={cn("rounded-md p-6", BORDER)}>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="mt-4 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-5/6" />
            <Skeleton className="mt-6 h-10 w-32" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Full-page loading indicator used while a route is being streamed or refreshed. */
export function LoadingScreen() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="flex min-h-screen items-center justify-center bg-brand-50/30 px-6 dark:bg-zinc-950">
      <div className="flex flex-col items-center gap-5 text-center">
        <BrandLogo />
        <LoaderCircle aria-hidden="true" className="h-7 w-7 animate-spin text-brand-600 dark:text-brand-400" />
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Loading your EcoLearn experience…</p>
        <span className="sr-only">Loading…</span>
      </div>
    </div>
  );
}
