import { cn } from "@/lib/utils/cn";
import { BORDER_COLOR, INTERACTIVE } from "@/lib/ui/styles";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

const BASE = cn(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold tracking-wide",
  "disabled:pointer-events-none disabled:opacity-50",
  INTERACTIVE,
);

const SECONDARY = `border ${BORDER_COLOR} bg-transparent hover:-translate-y-0.5 hover:border-brand-500/50 hover:bg-brand-50 dark:hover:border-brand-400/40 dark:hover:bg-brand-500/10`;

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: "border border-brand-600 bg-brand-600 text-white shadow-sm shadow-brand-900/15 hover:-translate-y-0.5 hover:bg-brand-700 hover:shadow-lg hover:shadow-brand-900/20 dark:border-brand-500 dark:bg-brand-500 dark:hover:bg-brand-400",
  secondary: SECONDARY,
  outline: SECONDARY,
  ghost: "border border-transparent bg-transparent hover:bg-brand-50 dark:hover:bg-brand-500/10",
  danger: SECONDARY,
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "h-8 px-3",
  md: "h-10 px-4",
  lg: "h-11 px-6",
  icon: "h-9 w-9",
};

/** Shared classes for links and non-button controls using the button treatment. */
export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(BASE, VARIANT_CLASSES[variant], SIZE_CLASSES[size], className);
}
