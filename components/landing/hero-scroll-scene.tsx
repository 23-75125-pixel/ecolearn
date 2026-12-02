import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, ShieldCheck, Sparkles } from "lucide-react";
import { buttonClasses } from "@/lib/ui/button-classes";
import { ICON_INLINE, SUBTEXT, TITLE } from "@/lib/ui/styles";
import { cn } from "@/lib/utils/cn";

const heroImage = "/landing/tutor.png";

export function HeroScrollScene() {
  return (
    <section aria-labelledby="hero-heading" className="border-b border-brand-600/15 bg-brand-50/60 dark:border-brand-400/15 dark:bg-brand-500/5">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:py-24">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-600/20 bg-white/70 px-3 py-1.5 text-xs font-semibold text-brand-600 dark:border-brand-400/30 dark:bg-zinc-950/50 dark:text-brand-400">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            One-on-one learning, made simple
          </div>
          <h1 id="hero-heading" className={cn(TITLE, "mt-6 max-w-lg text-balance text-4xl leading-tight text-zinc-950 sm:text-5xl lg:text-6xl dark:text-zinc-50")}>
            Find the right tutor. Learn with confidence.
          </h1>
          <p className={cn(SUBTEXT, "mt-5 max-w-lg text-base leading-7")}>EcoLearn connects you with an administrator-verified tutor for the subject, schedule, and goal you have right now.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/tutors" className={buttonClasses({ size: "lg" })}>
              Browse verified tutors
              <ArrowRight aria-hidden="true" className={ICON_INLINE} />
            </Link>
            <Link href="#how-it-works" className={buttonClasses({ variant: "outline", size: "lg" })}>
              How EcoLearn works
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck aria-hidden="true" className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              Admin-verified tutors
            </span>
            <span className="inline-flex items-center gap-2">
              <BookOpenCheck aria-hidden="true" className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              Book a real available slot
            </span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-2xl">
          <div className="overflow-hidden rounded-2xl border border-brand-600/20 bg-white p-2 shadow-[0_1.5rem_4rem_rgb(20_109_99_/_0.14)] dark:border-brand-400/20 dark:bg-zinc-900">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
              <Image
                src={heroImage}
                alt="A tutor guiding a young student through written work"
                fill
                priority
                quality={90}
                sizes="(max-width: 1024px) 100vw, 600px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-950/70 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-white">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/70">Your next step</p>
                  <p className="mt-1 text-lg font-medium">Starts with the right tutor.</p>
                </div>
                <span className="hidden items-center gap-2 rounded-full border border-white/20 bg-black/25 px-3 py-2 text-xs backdrop-blur sm:inline-flex">
                  <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                  Every tutor is admin-verified
                </span>
              </div>
            </div>
          </div>
          <div className="absolute -bottom-5 left-5 rounded-xl border border-brand-600/15 bg-white/95 px-4 py-3 shadow-lg shadow-brand-900/10 dark:border-brand-400/20 dark:bg-zinc-900/95">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Built around your goals</p>
            <p className="mt-1 text-sm font-semibold text-brand-600 dark:text-brand-400">Progress, one session at a time</p>
          </div>
        </div>
      </div>
    </section>
  );
}
