import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BookOpenCheck,
  CalendarCheck,
  CalendarClock,
  Code2,
  GraduationCap,
  LayoutDashboard,
  RotateCcw,
  ShieldCheck,
  Sigma,
} from "lucide-react";
import { SubjectExplorer } from "@/components/landing/subject-explorer";
import { SessionGallery } from "@/components/landing/session-gallery";
import { PersonaTabs } from "@/components/landing/persona-tabs";
import { FaqSection } from "@/components/landing/faq-accordion";
import { HeroScrollScene } from "@/components/landing/hero-scroll-scene";
import { HomeScrollReveal } from "@/components/landing/home-scroll-reveal";
import { buttonClasses } from "@/lib/ui/button-classes";
import { BORDER, BORDER_COLOR, ICON, ICON_INLINE, ITEM_TITLE, LANDING_CARD, SECTION, SUBTEXT, SURFACE } from "@/lib/ui/styles";
import { cn } from "@/lib/utils/cn";
import { createClient } from "@/lib/supabase/server";
import { getActiveSubjects } from "@/lib/queries/shared";

const REAL_WORLD = [
  {
    icon: Sigma,
    title: "Prepare for an exam",
    body: "Find focused one-on-one help for the topic, test, or deadline in front of you.",
  },
  {
    icon: GraduationCap,
    title: "Understand a difficult topic",
    body: "Work through the confusing part step by step with a tutor who can meet you where you are.",
  },
  {
    icon: Code2,
    title: "Build a practical skill",
    body: "Learn through real practice and feedback you can use beyond the next session.",
  },
];

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Verified tutor directory",
    body: "Every tutor is reviewed and approved by our admin team before appearing publicly.",
    span: "md:col-span-2",
  },
  {
    icon: CalendarClock,
    title: "Live availability",
    body: "Tutors publish weekly schedules that become bookable slots.",
    span: "",
  },
  {
    icon: CalendarCheck,
    title: "Conflict-free booking",
    body: "A session can never be double-booked.",
    span: "",
  },
  {
    icon: Bell,
    title: "Notifications that matter",
    body: "Bookings and updates in one inbox.",
    span: "",
  },
  {
    icon: LayoutDashboard,
    title: "Role-based dashboards",
    body: "Students, tutors, and admins each get their own workspace.",
    span: "",
  },
  {
    icon: RotateCcw,
    title: "Hassle-free cancellation",
    body: "Cancel up to 2 hours before a session and the slot reopens for others.",
    span: "md:col-span-2",
  },
];

function SectionHeading({ title, body }: { title: string; body?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h2 className={SECTION}>{title}</h2>
      {body ? <p className={cn(SUBTEXT, "mt-3 leading-6")}>{body}</p> : null}
    </div>
  );
}

const STEPS = [
  {
    number: "01",
    icon: ShieldCheck,
    title: "Find a verified tutor",
    body: "Browse tutors by subject, profile, and experience.",
  },
  {
    number: "02",
    icon: CalendarClock,
    title: "Choose an available time",
    body: "See live slots and book the session that fits your schedule.",
  },
  {
    number: "03",
    icon: BookOpenCheck,
    title: "Learn and keep moving",
    body: "Meet your tutor, get support, and track your sessions in one place.",
  },
];

export default async function HomePage() {
  const subjects = await getActiveSubjects(await createClient());
  return (
    <div className="overflow-x-clip bg-white dark:bg-zinc-950">
      <HomeScrollReveal>
        <HeroScrollScene />

      {/* Session image marquee follows the hero exchange before subjects. */}
      <div data-reveal className="mt-14 rounded-2xl border border-brand-600/10 bg-brand-50/30 py-10 dark:border-brand-400/10 dark:bg-brand-500/5 sm:py-14">
        <SessionGallery />
      </div>

      {/* Subjects: one consistent illustration set, one tab per subject */}
      <SubjectExplorer subjects={subjects} />

      {/* The reasons students actually come to EcoLearn */}
      <section id="real-world" data-reveal className={cn("border-y bg-brand-50/20", BORDER_COLOR, "dark:bg-brand-500/5")}>
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <SectionHeading
            title="Start with what you need help with."
            body="EcoLearn is built around the learner's next step: find a verified tutor, book a time that works, and get support for the work that matters now."
          />
          <div data-reveal-stagger className="mt-10 grid items-stretch gap-4 md:grid-cols-3">
            {REAL_WORLD.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className={cn(LANDING_CARD, BORDER)}>
                  <span className={cn("inline-flex h-9 w-9 items-center justify-center rounded-md", BORDER, SURFACE)}>
                    <Icon aria-hidden="true" className={cn(ICON, "transition-colors duration-300 group-hover:text-brand-600 dark:group-hover:text-brand-400")} />
                  </span>
                  <h3 className={cn(ITEM_TITLE, "mt-5")}>{item.title}</h3>
                  <p className={cn(SUBTEXT, "mt-2 leading-6")}>{item.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Product capabilities that make booking trustworthy */}
      <section id="features" data-reveal className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeading
          title="Book support with confidence."
          body="The platform handles the details so you can focus on learning."
        />
        <div data-reveal-stagger className="mt-12 grid items-stretch gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.title} className={cn(LANDING_CARD, BORDER, feature.span)}>
                <span className={cn("inline-flex h-9 w-9 items-center justify-center rounded-md", BORDER, SURFACE)}>
                  <Icon aria-hidden="true" className={cn(ICON, "transition-colors duration-300 group-hover:text-brand-600 dark:group-hover:text-brand-400")} />
                </span>
                <h3 className="mt-5 text-sm font-medium">{feature.title}</h3>
                <p className={cn(SUBTEXT, "mt-2 leading-6")}>{feature.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* The platform serves students, parents, and tutors with different needs */}
      <section data-reveal className="bg-brand-50/20 py-6 sm:py-10 dark:bg-brand-500/5">
        <SectionHeading title="Built for every part of the learning journey." />
        <div className="mt-10">
          <PersonaTabs />
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" data-reveal className={cn("border-y bg-brand-50/20", BORDER_COLOR, "dark:bg-brand-500/5")}>
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeading
            title="From question to booked session in three steps."
            body="No browsing through generic content. Find a person, a time, and a plan that fit you."
          />
          <div data-reveal-stagger className="mt-10 grid items-stretch gap-4 md:grid-cols-3">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.number} className={cn(LANDING_CARD, BORDER)}>
                  <div className="flex items-center justify-between">
                    <Icon aria-hidden="true" className={cn(ICON, "transition-colors duration-300 group-hover:text-brand-600 dark:group-hover:text-brand-400")} />
                    <span className={SUBTEXT}>{step.number}</span>
                  </div>
                  <h3 className="mt-6 text-sm font-medium">{step.title}</h3>
                  <p className={cn(SUBTEXT, "mt-2 leading-6")}>{step.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <div data-reveal><FaqSection /></div>

      {/* Final CTA */}
      <section data-reveal className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className={cn("rounded-2xl border-brand-600/15 bg-brand-50/50 px-6 py-16 text-center dark:border-brand-400/20 dark:bg-brand-500/10 sm:px-12", BORDER)}>
          <div className="mx-auto max-w-xl">
            <h2 className={cn(SECTION, "text-balance")}>Ready to find your tutor?</h2>
            <p className={cn(SUBTEXT, "mt-3 leading-6")}>Browse verified tutors, compare availability, and book your first session in minutes.</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/tutors" className={buttonClasses({ size: "lg" })}>
                Browse verified tutors
                <ArrowRight className={ICON_INLINE} />
              </Link>
            </div>
          </div>
        </div>
      </section>
      </HomeScrollReveal>
    </div>
  );
}
