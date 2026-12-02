"use client";

import { ErrorPanel } from "@/components/layout/error-panel";
import { ROLE_HOME } from "@/lib/constants/roles";

export default function TutorError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorPanel error={error} reset={reset} homeHref={ROLE_HOME.tutor} homeLabel="Back to dashboard" />;
}
