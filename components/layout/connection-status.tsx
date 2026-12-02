"use client";

import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";
import { ICON_INLINE } from "@/lib/ui/styles";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** A notice at the bottom of the screen while the device has no connection. */
export function ConnectionStatus() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  if (online) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-0 z-[70] flex items-center justify-center gap-2 bg-zinc-900 px-4 py-3 text-center text-sm text-zinc-50 dark:bg-zinc-100 dark:text-zinc-900"
    >
      <WifiOff aria-hidden="true" className={ICON_INLINE} />
      You&apos;re offline. Changes can&apos;t be saved until your connection returns.
    </div>
  );
}
