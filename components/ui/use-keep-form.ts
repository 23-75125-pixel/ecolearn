"use client";

import { startTransition, useCallback, useEffect, useRef, type FormEvent } from "react";

/**
 * Submits a form through a Server Action without losing what the person typed.
 *
 * React 19 clears every field of a `<form action={...}>` as soon as the action
 * finishes, even when it failed. On a slow or dropped connection that would
 * wipe a long form. Submitting through `onSubmit` instead keeps the fields, and
 * the form is cleared only after a successful save (`state.success`). Forms whose
 * fields ARE the saved data (a profile editor) pass `resetOnSuccess: false`.
 *
 * Usage:
 *   const [state, action, pending] = useActionState(serverAction, null);
 *   const { formRef, onSubmit } = useKeepFormOnError(action, state);
 *   <form ref={formRef} onSubmit={onSubmit}>...</form>
 */
export function useKeepFormOnError(
  action: (payload: FormData) => void,
  state: unknown,
  { resetOnSuccess = true }: { resetOnSuccess?: boolean } = {},
) {
  const formRef = useRef<HTMLFormElement>(null);

  const onSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      startTransition(() => action(formData));
    },
    [action],
  );

  const succeeded =
    typeof state === "object" && state !== null && "success" in state && Boolean((state as { success?: unknown }).success);

  useEffect(() => {
    if (resetOnSuccess && succeeded) formRef.current?.reset();
  }, [state, succeeded, resetOnSuccess]);

  return { formRef, onSubmit };
}
