import type { ReactNode } from "react";

/** Keeps the landing page content grouped without adding motion that distracts from the UI. */
export function HomeScrollReveal({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
