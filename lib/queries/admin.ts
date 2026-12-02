import { ACTIVE_APPOINTMENT_STATUSES, REVIEWABLE_APPLICATION_STATUSES } from "@/lib/constants/status";
import type { MetricSlug } from "@/lib/constants/admin-metrics";
import type { DbClient } from "@/lib/supabase/types";
import { todayInAppTimeZone } from "@/lib/utils/datetime";

/** `value` is null when the count could not be loaded: a failed request must never read as "0". */
export type AdminStat = { slug: MetricSlug; value: number | null };

const head = { count: "exact", head: true } as const;

/** Head-count queries for the cards on the admin dashboard. A failed count is reported as null. */
function countOf(result: { count: number | null; error: unknown }): number | null {
  return result.error ? null : (result.count ?? 0);
}

export async function loadAdminStats(client: DbClient): Promise<AdminStat[]> {
  const today = todayInAppTimeZone();
  const [students, tutors, pending, approved, rejected, upcoming, windows] = await Promise.all([
    client.from("profiles").select("id", head).eq("role", "student"),
    client.from("profiles").select("id", head).eq("role", "tutor"),
    client.from("tutor_applications").select("id", head).in("status", ["pending", "under_review"]),
    client.from("tutor_profiles").select("id", head).eq("is_active", true),
    client.from("tutor_applications").select("id", head).eq("status", "rejected"),
    client
      .from("appointments")
      .select("id, appointment_slots!inner(slot_date)", head)
      .in("status", ACTIVE_APPOINTMENT_STATUSES)
      .gte("appointment_slots.slot_date", today),
    client.from("availability").select("id", head),
  ]);

  return [
    { slug: "students", value: countOf(students) },
    { slug: "tutor-accounts", value: countOf(tutors) },
    { slug: "pending-applications", value: countOf(pending) },
    { slug: "approved-tutors", value: countOf(approved) },
    { slug: "rejected-applications", value: countOf(rejected) },
    { slug: "upcoming-appointments", value: countOf(upcoming) },
    { slug: "availability", value: countOf(windows) },
  ];
}

/**
 * Applications waiting for an admin decision, oldest first, with the applicant's name.
 * `tutor_applications` points at `profiles` twice (tutor_id, reviewed_by), so the embed names the key.
 */
export async function loadReviewQueue(client: DbClient) {
  const { data, error } = await client
    .from("tutor_applications")
    .select("id, status, submitted_at, profiles!tutor_applications_tutor_id_fkey(first_name, last_name)")
    .in("status", REVIEWABLE_APPLICATION_STATUSES)
    .order("submitted_at", { ascending: true });

  return { queue: data ?? [], failed: Boolean(error) };
}
