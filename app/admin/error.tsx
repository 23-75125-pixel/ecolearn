"use client";

import { ErrorPanel } from "@/components/layout/error-panel";
import { ROLE_HOME } from "@/lib/constants/roles";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorPanel error={error} reset={reset} homeHref={ROLE_HOME.admin} homeLabel="Back to dashboard" />;
}
