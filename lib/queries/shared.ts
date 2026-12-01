import type { DbClient } from "@/lib/supabase/types";

/**
 * Small server-side data-access layer. Pages call these named functions
 * instead of inlining Supabase query builders, so the schema access is in
 * one reviewable place per entity.
 */

export async function getActiveSubjects(client: DbClient) {
  const { data } = await client
    .from("subjects")
    .select("id, name")
    .eq("is_active", true)
    .order("name");
  return data ?? [];
}

/**
 * Same list, but a failed request throws instead of returning an empty list.
 * Use it where an empty list would be misleading (forms that ask the person to
 * pick subjects), and keep getActiveSubjects for pages that can simply omit it.
 */
export async function getActiveSubjectsOrThrow(client: DbClient) {
  const { data, error } = await client
    .from("subjects")
    .select("id, name")
    .eq("is_active", true)
    .order("name");
  if (error) throw new Error(`Could not load subjects: ${error.message}`);
  return data ?? [];
}

export async function getAllSubjects(client: DbClient) {
  const { data } = await client
    .from("subjects")
    .select("id, name, slug, is_active")
    .order("is_active", { ascending: false })
    .order("name");
  return data ?? [];
}

export async function getRecentNotifications(client: DbClient, profileId: string, limit = 8) {
  const { data } = await client
    .from("notifications")
    .select("id, title, body, is_read, created_at")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}
