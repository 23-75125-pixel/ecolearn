"use client";

import "./globals.css";

/**
 * The last safety net: it replaces the whole page when even the root layout
 * fails, so it must render its own <html> and <body>.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-zinc-50 p-4 font-sans text-zinc-900 antialiased dark:bg-zinc-950 dark:text-zinc-50">
        <div role="alert" className="w-full max-w-md rounded-md border border-zinc-300 p-6 dark:border-zinc-700">
          <h1 className="text-2xl font-semibold tracking-tighter">ECoLearn couldn&apos;t load</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-500 dark:text-zinc-400">
            Your connection may be slow or interrupted. Please try again.
          </p>
          {error.digest && <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">Reference: {error.digest}</p>}
          <button
            type="button"
            onClick={reset}
            className="mt-6 inline-flex h-10 items-center justify-center rounded-md border border-brand-600 bg-brand-600 px-4 text-sm font-medium text-white"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
