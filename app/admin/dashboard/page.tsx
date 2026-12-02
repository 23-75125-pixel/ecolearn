import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/lib/ui/button-classes";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { METRIC_LABELS } from "@/lib/constants/admin-metrics";
import { APPLICATION_STATUS_LABEL, APPLICATION_STATUS_TONE } from "@/lib/constants/status";
import { loadAdminStats, loadReviewQueue } from "@/lib/queries/admin";
import { getAllSubjects } from "@/lib/queries/shared";
import { createClient } from "@/lib/supabase/server";
import { DIVIDE, EMPTY_STATE, ICON, ICON_INLINE, INTERACTIVE, ITEM_TITLE, SUBTEXT, TITLE } from "@/lib/ui/styles";
import { cn } from "@/lib/utils/cn";
import { formatDateInAppTimeZone } from "@/lib/utils/datetime";
import { unwrapRelation } from "@/lib/utils/relations";
import { SubjectManager } from "@/components/admin/subject-manager";

// Offsets the sticky header (3.5rem) so an in-page link does not hide the section title.
const SECTION = "scroll-mt-20";
const JUMP_LINK = buttonClasses({ variant: "secondary", size: "sm" });

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const [stats, { queue, failed }, subjects] = await Promise.all([
    loadAdminStats(supabase),
    loadReviewQueue(supabase),
    getAllSubjects(supabase),
  ]);
  const someStatsMissing = stats.some((stat) => stat.value === null);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className={TITLE}>Admin dashboard</h1>
      <p className={cn(SUBTEXT, "mt-1")}>Review tutor applications, check the numbers and manage the subject catalog.</p>

      <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-2">
        <a href="#review" className={JUMP_LINK}>
          Review queue{!failed && queue.length > 0 ? ` (${queue.length})` : ""}
        </a>
        <a href="#metrics" className={JUMP_LINK}>Metrics</a>
        <a href="#subjects" className={JUMP_LINK}>Subjects</a>
      </nav>

      <Card id="review" className={cn("mt-8", SECTION)}>
        <CardHeader>
          <CardTitle>Applications awaiting review</CardTitle>
          <CardDescription>Oldest first. Open an application to read it and decide.</CardDescription>
        </CardHeader>

        {failed ? (
          <Alert>
            We couldn&apos;t load the applications.{" "}
            <Link href="/admin/dashboard" className="font-medium underline">Reload the page</Link> to try again.
          </Alert>
        ) : queue.length === 0 ? (
          <div className={EMPTY_STATE}>
            Nothing needs your attention right now.
          </div>
        ) : (
          <ul className={DIVIDE} aria-label="Applications awaiting review">
            {queue.map((app) => {
              const applicant = unwrapRelation(app.profiles);
              return (
                <li key={app.id} data-testid="review-item" className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className={cn(ITEM_TITLE, "break-words")}>
                      {applicant?.first_name} {applicant?.last_name}
                    </p>
                    {app.submitted_at && (
                      <p className={SUBTEXT}>
                        Submitted {formatDateInAppTimeZone(app.submitted_at)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={APPLICATION_STATUS_TONE[app.status]}>
                      {APPLICATION_STATUS_LABEL[app.status]}
                    </Badge>
                    <Link
                      href={`/admin/applications/${app.id}`}
                      aria-label={`Review application from ${applicant?.first_name ?? ""} ${applicant?.last_name ?? ""}`.trim()}
                      className={buttonClasses({ variant: "secondary", size: "sm" })}
                    >
                      Review
                      <ArrowUpRight aria-hidden="true" className={ICON} />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <section id="metrics" aria-label="Metrics" className={cn("mt-8", SECTION)}>
        {someStatsMissing && (
          <Alert className="mb-4">
            Some figures couldn&apos;t be loaded and are shown as &ldquo;&mdash;&rdquo;.{" "}
            <Link href="/admin/dashboard" className="font-medium underline">Reload the page</Link> to try again.
          </Alert>
        )}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {stats.map((stat) => (
            <Link
              key={stat.slug}
              href={`/admin/metrics/${stat.slug}`}
              aria-label={`View ${METRIC_LABELS[stat.slug].toLowerCase()} data`}
              className={cn("rounded-md", INTERACTIVE)}
            >
              <Card className="h-full p-4 transition-transform duration-150 hover:-translate-y-0.5">
                <div className="flex items-start justify-between gap-2">
                  <p className={TITLE}>{stat.value ?? "\u2014"}</p>
                  <ArrowUpRight aria-hidden="true" className={ICON_INLINE} />
                </div>
                <p className={cn(SUBTEXT, "mt-1")}>{METRIC_LABELS[stat.slug]}</p>
                <p className={cn(SUBTEXT, "mt-3 text-xs")}>View details</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <div id="subjects" className={cn("mt-8", SECTION)}>
        <SubjectManager subjects={subjects} />
      </div>
    </div>
  );
}
