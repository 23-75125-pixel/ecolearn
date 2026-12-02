"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { CircleAlert, CircleCheck, LoaderCircle, X } from "lucide-react";
import { buttonClasses } from "@/lib/ui/button-classes";
import { cn } from "@/lib/utils/cn";
import { BORDER, ICON, ICON_INLINE, SECTION, SUBTEXT } from "@/lib/ui/styles";

const OVERLAY =
  "fixed inset-0 z-[60] flex min-h-dvh w-full items-center justify-center overflow-y-auto bg-zinc-950/40 p-4 backdrop-blur-sm sm:p-6";
// Capped to the screen height so the buttons stay reachable on a small phone, in landscape or at high zoom.
const PANEL = cn("mx-auto max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl bg-white p-6 shadow-2xl shadow-brand-900/15 sm:max-w-sm dark:bg-zinc-950", BORDER);

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keyboard and focus behaviour shared by both dialogs: Escape closes, Tab stays
 * inside, focus moves in when the dialog opens and returns to where it was when
 * it closes, and the page behind does not scroll.
 */
function useDialogBehavior(open: boolean, onClose: () => void) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const items = () => (panel ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)) : []);
    (panel?.querySelector<HTMLElement>("[data-autofocus]") ?? items()[0])?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = items();
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  return panelRef;
}

export function ActionDialog({ error, success, onClose }: { error?: string; success?: string; onClose?: () => void }) {
  const message = error ?? success;
  const dialogId = useId();
  const [dismissedMessage, setDismissedMessage] = useState<string | null>(null);
  const open = Boolean(message && message !== dismissedMessage);

  const dismiss = useCallback(() => {
    if (message) setDismissedMessage(message);
    onClose?.();
  }, [message, onClose]);

  const panelRef = useDialogBehavior(open, dismiss);

  if (!open || !message) return null;
  const isError = Boolean(error);
  return (
    <div className={OVERLAY} role="presentation">
      <div ref={panelRef} role="alertdialog" aria-modal="true" aria-labelledby={`${dialogId}-title`} aria-describedby={`${dialogId}-message`} className={PANEL}>
        <div className="flex items-start gap-3">
          {isError ? <CircleAlert aria-hidden="true" className={cn(ICON, "mt-1.5 text-red-600 dark:text-red-400")} /> : <CircleCheck aria-hidden="true" className={cn(ICON, "mt-1.5 text-brand-600 dark:text-brand-400")} />}
          <div className="min-w-0 flex-1">
            <h2 id={`${dialogId}-title`} className={SECTION}>{isError ? "Something went wrong" : "Success"}</h2>
            <p id={`${dialogId}-message`} className={cn(SUBTEXT, "mt-2 break-words leading-6")}>{message}</p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className={buttonClasses({ variant: "ghost", size: "icon", className: "-mr-2 -mt-2" })}
            aria-label="Close dialog"
            title="Close dialog"
          >
            <X aria-hidden="true" className={ICON} />
          </button>
        </div>
        <button
          type="button"
          data-autofocus
          onClick={dismiss}
          className={buttonClasses({ className: "mt-6 w-full" })}
        >
          OK
        </button>
      </div>
    </div>
  );
}

/**
 * A button that asks "are you sure?" before submitting the form it sits in.
 * While that form is being sent the button is disabled, so a double click
 * cannot send the request twice. Pass `pending` for forms that are submitted
 * with `useKeepFormOnError` (those do not report their status to the form).
 */
export function ConfirmSubmit({
  message,
  children,
  className = "",
  pending,
  disabled,
}: {
  message: string;
  children: ReactNode;
  className?: string;
  pending?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const dialogId = useId();
  const formRef = useRef<HTMLFormElement | null>(null);
  const formStatus = useFormStatus();
  const isPending = pending ?? formStatus.pending;
  const close = useCallback(() => setOpen(false), []);
  const panelRef = useDialogBehavior(open, close);

  return <>
    <button
      type="button"
      disabled={disabled || isPending}
      aria-busy={isPending || undefined}
      onClick={(event) => { formRef.current = event.currentTarget.closest("form"); setOpen(true); }}
      className={cn(className, "disabled:pointer-events-none disabled:opacity-50")}
    >
      {isPending && <LoaderCircle aria-hidden="true" className={cn(ICON_INLINE, "animate-spin")} />}
      {children}
    </button>
    {open && (
      <div className={OVERLAY} role="presentation">
        <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={`${dialogId}-title`} aria-describedby={`${dialogId}-message`} className={PANEL}>
          <h2 id={`${dialogId}-title`} className={SECTION}>Please confirm</h2>
          <p id={`${dialogId}-message`} className={cn(SUBTEXT, "mt-2 break-words leading-6")}>{message}</p>
          <div className="mt-6 flex gap-2">
            <button type="button" data-autofocus onClick={close} className={buttonClasses({ variant: "secondary", className: "flex-1" })}>Cancel</button>
            <button type="button" onClick={() => { formRef.current?.requestSubmit(); setOpen(false); }} className={buttonClasses({ className: "flex-1" })}>Continue</button>
          </div>
        </div>
      </div>
    )}
  </>;
}
