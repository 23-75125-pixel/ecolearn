"use client";

import { useSyncExternalStore } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { AppointmentList } from "@/components/appointments/appointment-list";
import { ConfirmSubmit } from "@/components/ui/action-dialog";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonClasses } from "@/lib/ui/button-classes";
import type { AppointmentActor } from "@/lib/appointments/rules";
import type { AppointmentHandlers } from "@/lib/appointments/types";
import type { AppointmentView } from "@/lib/appointments/view";
import { ICON_INLINE, SUBTEXT } from "@/lib/ui/styles";

export function SessionHistory({
  appointments,
  handlers,
  actor,
}: {
  appointments: AppointmentView[];
  handlers: AppointmentHandlers;
  actor: AppointmentActor;
}) {
  const storageKey = `ecolearn:${actor}-session-history-hidden`;
  const cleared = useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener("storage", onStoreChange);
      window.addEventListener("ecolearn-session-history", onStoreChange);
      return () => {
        window.removeEventListener("storage", onStoreChange);
        window.removeEventListener("ecolearn-session-history", onStoreChange);
      };
    },
    () => window.localStorage.getItem(storageKey) === "1",
    () => false,
  );

  function clearHistory() {
    window.localStorage.setItem(storageKey, "1");
    window.dispatchEvent(new Event("ecolearn-session-history"));
  }

  function restoreHistory() {
    window.localStorage.removeItem(storageKey);
    window.dispatchEvent(new Event("ecolearn-session-history"));
  }

  if (cleared) {
    return (
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Session history</CardTitle>
          <CardDescription>Your completed sessions are hidden from this dashboard.</CardDescription>
        </CardHeader>
        <div className="flex flex-col items-start gap-3 rounded-lg border border-brand-600/15 bg-brand-50/50 p-4 dark:border-brand-400/15 dark:bg-brand-500/5">
          <p className={SUBTEXT}>Your session records are still safely preserved for platform reporting.</p>
          <button type="button" onClick={restoreHistory} className={buttonClasses({ variant: "secondary", size: "sm" })}>
            <RotateCcw aria-hidden="true" className={ICON_INLINE} />
            Show history again
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="min-w-0">
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>Session history</CardTitle>
            <CardDescription>Completed, cancelled and missed sessions.</CardDescription>
          </div>
          <form onSubmit={(event) => { event.preventDefault(); clearHistory(); }}>
            <ConfirmSubmit
              message="Hide your completed session history from this dashboard? The records will not be deleted."
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              <Trash2 aria-hidden="true" className={ICON_INLINE} />
              Clear history
            </ConfirmSubmit>
          </form>
        </div>
      </CardHeader>
      <AppointmentList appointments={appointments} actor={actor} handlers={handlers} />
    </Card>
  );
}
