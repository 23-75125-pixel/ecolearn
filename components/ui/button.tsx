"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { buttonClasses } from "@/lib/ui/button-classes";
import { ICON_INLINE } from "@/lib/ui/styles";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant = "primary", size = "md", isLoading, disabled, children, ...props },
    ref,
  ) => {
    const { pending: formPending } = useFormStatus();
    const busy = Boolean(isLoading || formPending);

    return (
      <button
        ref={ref}
        disabled={disabled || busy}
        aria-busy={busy || undefined}
        className={buttonClasses({ variant, size, className })}
        {...props}
      >
        {busy && <LoaderCircle aria-hidden="true" className={cn(ICON_INLINE, "animate-spin")} />}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";
