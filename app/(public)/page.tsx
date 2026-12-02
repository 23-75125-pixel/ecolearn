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
import { buttonClasses } from "@/components/ui/button";
import { BORDER, BORDER_COLOR, ICON, ICON_INLINE, ITEM_TITLE, SECTION, SUBTEXT, SURFACE } from "@/lib/ui/styles";
import { cn } from "@/lib/utils/cn";
import { createClient } from "@/lib/supabase/server";
import { getActiveSubjects } from "@/lib/queries/shared";

const REAL_WORLD = [
  {
    icon: Sigma,
    title: "The quiz is on Monday",
    body: "Get one-on-one help with the exact topic you're stuck on, before it costs you a grade.",
  },
  {
    icon: GraduationCap,
    title: "Entrance exams are coming",
    body: "Prepare with a tutor who has been through it and can show you what to focus on.",
  },
  {
    icon: Code2,
    title: "You want a skill for work",
    body: "Learn programming by building real things, with someone who reviews your work.",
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
    title: "Choose your guide",
    body: "Browse tutors by subject and experience.",
  },
  {
    number: "02",
    icon: CalendarClock,
    title: "Find your rhythm",
    body: "See real availability and book a session.",
  },
  {
    number: "03",
    icon: BookOpenCheck,
    title: "Keep moving forward",
    body: "Build confidence through consistent practice.",
  },
];

export default async function HomePage() {
  const subjects = await getActiveSubjects(await createClient());
  return (
    <div className="overflow-x-clip bg-white dark:bg-zinc-950">
      <HomeScrollReveal>
        <HeroScrollScene />

      {/* Session image marquee follows the hero exchange before subjects. */}
      <div className="mt-14 rounded-2xl border border-brand-600/10 bg-brand-50/30 py-10 dark:border-brand-400/10 dark:bg-brand-500/5 sm:py-14">
        <SessionGallery />
      </div>

      {/* Subjects: one consistent illustration set, one tab per subject */}
      <SubjectExplorer subjects={subjects} />

      {/* Real-world message */}
      <section id="real-world" className={cn("border-y bg-brand-50/20", BORDER_COLOR, "dark:bg-brand-500/5")}>
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <SectionHeading
            title="Learning that works in real life."
            body="Good tutoring is not about perfect slides. It is about the test you have on Monday, the exam you are preparing for, and the skills you want to use tomorrow."
          />
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {REAL_WORLD.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className={cn("rounded-md p-6", BORDER)}>
                  <span className={cn("inline-flex h-9 w-9 items-center justify-center rounded-md", BORDER, SURFACE)}>
                    <Icon aria-hidden="true" className={ICON} />
                  </span>
                  <h3 className={cn(ITEM_TITLE, "mt-5")}>{item.title}</h3>
                  <p className={cn(SUBTEXT, "mt-2 leading-6")}>{item.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Feature grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeading title="Everything a tutoring platform should be." />
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.title} className={cn("rounded-md p-6", BORDER, feature.span)}>
                <span className={cn("inline-flex h-9 w-9 items-center justify-center rounded-md", BORDER, SURFACE)}>
                  <Icon aria-hidden="true" className={ICON} />
                </span>
                <h3 className="mt-5 text-sm font-medium">{feature.title}</h3>
                <p className={cn(SUBTEXT, "mt-2 leading-6")}>{feature.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Personas — tabbed section */}
      <section className="bg-brand-50/20 py-6 sm:py-10 dark:bg-brand-500/5">
        <SectionHeading title="One platform. Three very different days." />
        <div className="mt-10">
          <PersonaTabs />
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className={cn("border-y bg-brand-50/20", BORDER_COLOR, "dark:bg-brand-500/5")}>
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeading title="Simple steps. Better support." />
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.number} className={cn("rounded-md p-6", BORDER)}>
                  <div className="flex items-center justify-between">
                    <Icon aria-hidden="true" className={ICON} />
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
      <FaqSection />

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className={cn("rounded-2xl border-brand-600/15 bg-brand-50/50 px-6 py-16 text-center dark:border-brand-400/20 dark:bg-brand-500/10 sm:px-12", BORDER)}>
          <div className="mx-auto max-w-xl">
            <h2 className={cn(SECTION, "text-balance")}>Ready to learn with more confidence?</h2>
            <p className={cn(SUBTEXT, "mt-3 leading-6")}>Create a free account and book your first session in minutes.</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/register" className={buttonClasses({ size: "lg" })}>
                Start learning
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
