import Image from "next/image";
import { BORDER, SECTION, SUBTEXT } from "@/lib/ui/styles";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils/cn";

const MOMENTS = [
  {
    src: "/carousel/carousel1.png",
    alt: "A Filipino classroom learning session",
    caption: "Learning together",
    note: "A supportive classroom built around every learner.",
  },
  {
    src: "/carousel/carousel2.png",
    alt: "A tutor explaining a lesson to students",
    caption: "Explaining it step by step",
    note: "Hard topics broken into small, clear steps.",
  },
  {
    src: "/carousel/carousel3.png",
    alt: "Students participating in a classroom discussion",
    caption: "Making ideas easy to see",
    note: "Examples and visuals that make it click.",
  },
  {
    src: "/carousel/carousel4.png",
    alt: "Students working together during a learning activity",
    caption: "Practising with confidence",
    note: "Guided practice that turns questions into progress.",
  },
  {
    src: "/carousel/carousel5.png",
    alt: "A teacher supporting students during classwork",
    caption: "Support when it matters",
    note: "Patient guidance for the work in front of you.",
  },
  {
    src: "/carousel/carousel6.png",
    alt: "Students learning together in a Filipino classroom",
    caption: "Growing as a group",
    note: "Learn with peers who are moving forward too.",
  },
  {
    src: "/carousel/carousel7.png",
    alt: "A teacher leading an engaging classroom lesson",
    caption: "Keeping learning engaging",
    note: "Clear lessons that keep curiosity moving.",
  },
];

export function SessionGallery() {
  const cards = [...MOMENTS, ...MOMENTS];

  return (
    <section aria-labelledby="sessions-heading" className="overflow-hidden pb-6 sm:pb-8">
      <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
        <h2 id="sessions-heading" className={SECTION}>
          See the kind of support you can book.
        </h2>
        <p className={cn(SUBTEXT, "mt-3 leading-6")}>Focused, patient sessions built around the learner, subject, and goal in front of you.</p>
      </div>
      <div className="marquee mt-10" tabIndex={0} aria-label="Session examples carousel">
        <div
          className="animate-marquee flex w-max gap-6 px-4 sm:px-6"
          style={{ "--marquee-duration": "32s" } as CSSProperties}
        >
          {cards.map((moment, index) => (
            <figure key={`${moment.src}-${index}`} className="w-[min(78vw,24rem)] shrink-0">
              <div className={cn("relative aspect-[4/3] overflow-hidden rounded-md", BORDER)}>
                <Image
                  src={moment.src}
                  alt={index >= MOMENTS.length ? "" : moment.alt}
                  fill
                  quality={88}
                  sizes="(max-width: 768px) 78vw, 384px"
                  className="object-cover"
                />
              </div>
              <figcaption className="mt-3">
                <span className="block text-sm font-medium">{moment.caption}</span>
                <span className={cn(SUBTEXT, "mt-0.5 block")}>{moment.note}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
