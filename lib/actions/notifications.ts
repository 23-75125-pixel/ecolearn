"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { parseUuid } from "@/lib/validations/common";
import { ROLE_HOME } from "@/lib/constants/roles";

/** Marks one of the signed-in user's own notifications as read (any role). */
export type NotificationActionState = { error?: string; success?: string } | null;

export async function markNotificationRead(
  _previous: NotificationActionState,
  formData: FormData,
): Promise<NotificationActionState> {
  const profile = await getCurrentProfile();
  const notificationId = parseUuid(formData, "notificationId");
  if (!profile || !notificationId) return { error: "This notification could not be found." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("profile_id", profile.id);
  if (error) return { error: "Unable to mark this notification as read. Please try again." };

  revalidatePath(ROLE_HOME[profile.role]);
  return { success: "Notification marked as read." };
}

/** Marks every notification owned by the signed-in user as read. */
export async function markAllNotificationsRead(
  _previous: NotificationActionState,
  _formData: FormData,
): Promise<NotificationActionState> {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "You must be signed in to update notifications." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("profile_id", profile.id)
    .eq("is_read", false);
  if (error) return { error: "Unable to mark all notifications as read. Please try again." };

  revalidatePath(ROLE_HOME[profile.role]);
  return { success: "All notifications are marked as read." };
}

/** Removes every notification owned by the signed-in user. */
export async function clearAllNotifications(
  _previous: NotificationActionState,
  _formData: FormData,
): Promise<NotificationActionState> {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "You must be signed in to clear notifications." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .delete()
    .eq("profile_id", profile.id);
  if (error) return { error: "Unable to clear notifications. Please try again." };

  revalidatePath(ROLE_HOME[profile.role]);
  return { success: "All notifications were cleared." };
}
