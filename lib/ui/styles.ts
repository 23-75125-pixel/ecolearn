/**
 * Single source of truth for the design system (soft green surfaces + one green brand accent).
 *
 * Every interactive element in the app composes these constants so the
 * transition, hover, and focus rules can never drift between components.
 * All values are complete Tailwind class strings, so Tailwind's scanner picks
 * them up from this file.
 */

/* ---- Interaction: identical on every clickable element ---- */
const TRANSITION = "transition-all duration-200 ease-in-out";
const HOVER = "hover:scale-[1.01] hover:opacity-95";
const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-50 dark:focus-visible:ring-brand-400/50 dark:focus-visible:ring-offset-zinc-950";
export const INTERACTIVE = `${TRANSITION} ${HOVER} ${FOCUS}`;

/* ---- Borders & surfaces (clear and consistent with a soft green tint) ---- */
export const BORDER_COLOR = "border-brand-600/20 dark:border-brand-400/20";
export const BORDER = `border ${BORDER_COLOR}`;
export const SURFACE = "bg-brand-50/70 dark:bg-brand-500/10";
export const DIVIDE = "divide-y divide-brand-600/15 dark:divide-brand-400/15";

/* ---- Landing-page cards: equal height, balanced spacing, and a soft lift ---- */
export const LANDING_CARD =
  "group h-full rounded-xl p-6 transition-all duration-300 ease-in-out hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/10 hover:border-2 hover:border-brand-600/50 dark:hover:border-brand-400/50";

/** Slightly stronger outline for authentication panels and their related forms. */
export const AUTH_CARD = "border-2 border-brand-600/30 dark:border-brand-400/30";

/* ---- Typography ---- */
export const TITLE = "text-3xl font-semibold tracking-tighter";
export const SECTION = "text-xl font-medium";
export const ITEM_TITLE = "text-sm font-medium";
export const SUBTEXT = "text-sm text-zinc-500 dark:text-zinc-400";

/* ---- Icons (lucide-react only) ---- */
/** Default for icons in lists, inputs, and cards. */
export const ICON = "w-4 h-4 shrink-0 text-zinc-500 dark:text-zinc-400 stroke-[1.75]";
/** For icons inside buttons / active links, where the colour must be inherited. */
export const ICON_INLINE = "w-4 h-4 shrink-0 stroke-[1.75]";
/** Inside text-xs badges only (not an interactive element). */
export const ICON_BADGE = "w-3 h-3 shrink-0 stroke-[1.75]";

/* ---- Accent: brand green (primary CTAs + active states only) ---- */
const ACCENT_TEXT = "text-brand-600 dark:text-brand-400";
export const ACTIVE = `bg-brand-50 dark:bg-brand-500/15 ${ACCENT_TEXT}`;

/* ---- Form fields ---- */
const FIELD_BASE = `w-full rounded-md border-2 bg-white/70 hover:border-brand-500 dark:bg-zinc-950/40 dark:hover:border-brand-400 px-3 text-sm placeholder:text-zinc-500 dark:placeholder:text-zinc-400 ${TRANSITION} ${FOCUS} disabled:cursor-not-allowed disabled:opacity-50`;
const FIELD_INVALID = "border-red-600 dark:border-red-400";

export function fieldClasses(invalid?: boolean) {
  return `${FIELD_BASE} ${invalid ? FIELD_INVALID : BORDER_COLOR}`;
}

/* ---- Empty states ---- */
export const EMPTY_STATE = `rounded-md border border-dashed ${BORDER_COLOR} p-8 text-center ${SUBTEXT}`;

/* ---- Text links inside sentences ---- */
export const TEXT_LINK = `inline-block rounded-md font-medium ${ACCENT_TEXT} ${INTERACTIVE}`;
