"use server";

import { revalidatePath } from "next/cache";
import { requireRoleClient } from "@/lib/auth/session";
import type { DbClient } from "@/lib/supabase/types";
import type { AppointmentActionState } from "@/lib/appointments/types";
import { appTimeToDate } from "@/lib/utils/datetime";
import { CONNECTION_MESSAGE, isConnectionFailure } from "@/lib/utils/connection";
import { friendlyDatabaseMessage } from "@/lib/utils/db-errors";
import { diffIds } from "@/lib/utils/id-diff";
import { parseUuid, uuidSchema } from "@/lib/validations/common";
import {
  CREDENTIAL_FILE_TYPES,
  hasValidFileSignature,
  parseApplicationForm,
  type ApplicationInput,
} from "@/lib/validations/application";
import { availabilitySchema, cancellationReasonSchema, profileSchema } from "@/lib/validations/tutor";

export type TutorFormState = {
  error?: string;
  success?: string;
  /** One message per invalid field, keyed by the field's name. */
  fieldErrors?: Record<string, string>;
} | null;

/* ---------------------------------------------------------------------------
 * Tutor application
 * ------------------------------------------------------------------------- */

/**
 * A tutor has at most one application, so it is found by the signed-in user — never by an id from the form.
 * A failed lookup is reported as an error, never as "no application": treating it as "none yet" would try
 * to create a second application for a tutor who already has one.
 */
async function findApplication(
  supabase: DbClient,
  tutorId: string,
): Promise<{ existing: { id: string; hasCredential: boolean } | null } | { error: string }> {
  const { data, error } = await supabase
    .from("tutor_applications")
    .select("id, tutor_credentials(id)")
    .eq("tutor_id", tutorId)
    .maybeSingle();
  if (error) {
    return { error: isConnectionFailure(error) ? CONNECTION_MESSAGE : "We couldn't check your existing application. Please try again." };
  }
  return { existing: data ? { id: data.id, hasCredential: data.tutor_credentials.length > 0 } : null };
}

/** Updates the existing application, or creates it as a draft. */
async function saveApplicationRow(
  supabase: DbClient,
  tutorId: string,
  existingId: string | null,
  data: ApplicationInput,
): Promise<{ id: string } | { error: string }> {
  const row = {
    school_name: data.schoolName,
    degree: data.degree,
    major: data.major,
    graduation_year: data.graduationYear,
    academic_achievements: data.academicAchievements ?? null,
    teaching_experience_summary: data.experience,
    years_experience: data.yearsExperience,
    teaching_approach: data.teachingApproach,
    preferred_modes: data.preferredModes,
  };

  if (existingId) {
    const { error } = await supabase
      .from("tutor_applications")
      .update(row)
      .eq("id", existingId)
      .eq("tutor_id", tutorId);
    if (error) return { error: friendlyDatabaseMessage(error, "Unable to save your application. Please check the details and try again.") };
    return { id: existingId };
  }

  const { data: created, error } = await supabase
    .from("tutor_applications")
    .insert({ ...row, tutor_id: tutorId, status: "draft" })
    .select("id")
    .single();
  if (error || !created) {
    return { error: error ? friendlyDatabaseMessage(error, "Unable to submit your application. Please try again.") : "Unable to submit your application. Please try again." };
  }
  return { id: created.id };
}

/**
 * Makes the saved subjects match the selection: new ones are added first and
 * unselected ones removed after. If the connection drops half-way the
 * application keeps its previous subjects instead of ending up with none.
 * Returns an error message or null.
 */
async function replaceApplicationSubjects(
  supabase: DbClient,
  applicationId: string,
  subjectIds: string[],
): Promise<string | null> {
  const failure = "Application saved, but subjects could not be saved. Please try again.";

  const { data: existing, error: readError } = await supabase
    .from("tutor_application_subjects")
    .select("subject_id")
    .eq("application_id", applicationId);
  if (readError) return failure;

  const { toAdd, toRemove } = diffIds((existing ?? []).map((row) => row.subject_id), subjectIds);

  if (toAdd.length > 0) {
    const { error } = await supabase
      .from("tutor_application_subjects")
      .insert(toAdd.map((subject_id) => ({ application_id: applicationId, subject_id })));
    if (error) return failure;
  }
  if (toRemove.length > 0) {
    const { error } = await supabase
      .from("tutor_application_subjects")
      .delete()
      .eq("application_id", applicationId)
      .in("subject_id", toRemove);
    if (error) return failure;
  }
  return null;
}

/** A display-safe copy of the uploaded file name (no paths, no control characters). */
function cleanFileName(name: string): string {
  return name.replace(/[\\/]/g, "_").replace(/[^\x20-\x7E]/g, "").trim().slice(0, 150) || "document";
}

/** Uploads a credential file and records its metadata. Returns an error message or null. */
async function saveCredential(
  supabase: DbClient,
  tutorId: string,
  applicationId: string,
  credentialType: ApplicationInput["credentialType"],
  file: File,
): Promise<string | null> {
  // Type and size were checked by parseApplicationForm; this checks the file's real content.
  if (!(await hasValidFileSignature(file))) return "That file does not look like a real PDF, JPG, or PNG.";

  // The stored name is generated by us; the user's file name never becomes part of the path.
  const storagePath = `${tutorId}/${applicationId}/${crypto.randomUUID()}.${CREDENTIAL_FILE_TYPES[file.type]}`;

  const { error: uploadError } = await supabase.storage
    .from("tutor-credentials")
    .upload(storagePath, file, { contentType: file.type, upsert: false });
  if (uploadError) {
    return isConnectionFailure({ code: "", message: uploadError.message })
      ? "Application saved, but the upload was interrupted by your connection. Please submit again to retry the upload."
      : "Application saved, but the credential upload failed. Please try again.";
  }

  const { error: recordError } = await supabase.from("tutor_credentials").insert({
    application_id: applicationId,
    credential_type: credentialType,
    storage_path: storagePath,
    file_name: cleanFileName(file.name),
    mime_type: file.type,
    file_size: file.size,
  });
  if (recordError) {
    // Do not leave a file behind that no record points to.
    await supabase.storage.from("tutor-credentials").remove([storagePath]);
    return "Application saved, but the credential record failed. Please try again.";
  }
  return null;
}

/** Marks a saved application as pending admin review. Returns an error message or null. */
async function submitForReview(
  supabase: DbClient,
  applicationId: string,
  tutorId: string,
): Promise<string | null> {
  const { error } = await supabase
    .from("tutor_applications")
    .update({ status: "pending" })
    .eq("id", applicationId)
    .eq("tutor_id", tutorId);
  return error ? "Your application was saved, but could not be submitted for review." : null;
}

export async function saveTutorApplication(
  _previous: TutorFormState,
  formData: FormData,
): Promise<TutorFormState> {
  const { profile, supabase } = await requireRoleClient("tutor");

  const found = await findApplication(supabase, profile.id);
  if ("error" in found) return { error: found.error };
  const existing = found.existing;
  const parsed = parseApplicationForm(formData, { hasCredential: existing?.hasCredential ?? false });
  if ("errors" in parsed) return { fieldErrors: parsed.errors };

  const { data, file } = parsed;
  const saved = await saveApplicationRow(supabase, profile.id, existing?.id ?? null, data);
  if ("error" in saved) return { error: saved.error };

  const subjectsError = await replaceApplicationSubjects(supabase, saved.id, data.subjectIds);
  if (subjectsError) return { error: subjectsError };

  if (file) {
    const credentialError = await saveCredential(supabase, profile.id, saved.id, data.credentialType, file);
    if (credentialError) return { error: credentialError };
  }

  const submitError = await submitForReview(supabase, saved.id, profile.id);
  if (submitError) return { error: submitError };

  revalidatePath("/tutor/dashboard");
  return { success: "Your application was submitted for admin review." };
}

export async function saveTutorSubjects(
  _previous: TutorFormState,
  formData: FormData,
): Promise<TutorFormState> {
  const { profile, supabase } = await requireRoleClient("tutor");
  const subjectIds = formData
    .getAll("subjectIds")
    .map((value) => uuidSchema.safeParse(value))
    .filter((result): result is { success: true; data: string } => result.success)
    .map((result) => result.data);
  if (subjectIds.length === 0) return { error: "Choose at least one subject." };

  const uniqueSubjectIds = [...new Set(subjectIds)];
  const { data: activeSubjects, error: subjectsError } = await supabase
    .from("subjects")
    .select("id")
    .eq("is_active", true)
    .in("id", uniqueSubjectIds);
  if (subjectsError) return { error: friendlyDatabaseMessage(subjectsError, "Unable to check the subjects. Please try again.") };
  if (activeSubjects.length !== uniqueSubjectIds.length) {
    return { error: "Choose only active subjects from the catalog." };
  }

  const { data: tutorProfile, error: tutorProfileError } = await supabase
    .from("tutor_profiles")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (tutorProfileError) return { error: friendlyDatabaseMessage(tutorProfileError, "Unable to load your tutor profile. Please try again.") };
  if (!tutorProfile) return { error: "Your tutor profile is not ready yet." };

  // Add the new subjects first and remove the unselected ones after, so a dropped connection
  // half-way never leaves the tutor with no subjects (and out of the directory).
  const { data: currentRows, error: currentError } = await supabase
    .from("tutor_subjects")
    .select("subject_id")
    .eq("tutor_profile_id", tutorProfile.id);
  if (currentError) return { error: friendlyDatabaseMessage(currentError, "Unable to update your subjects. Please try again.") };

  const { toAdd, toRemove } = diffIds((currentRows ?? []).map((row) => row.subject_id), uniqueSubjectIds);

  if (toAdd.length > 0) {
    const { error: insertError } = await supabase.from("tutor_subjects").insert(
      toAdd.map((subject_id) => ({ tutor_profile_id: tutorProfile.id, subject_id })),
    );
    if (insertError) return { error: friendlyDatabaseMessage(insertError, "Unable to save your subjects. Please try again.") };
  }
  if (toRemove.length > 0) {
    const { error: deleteError } = await supabase
      .from("tutor_subjects")
      .delete()
      .eq("tutor_profile_id", tutorProfile.id)
      .in("subject_id", toRemove);
    if (deleteError) return { error: friendlyDatabaseMessage(deleteError, "Unable to update your subjects. Please try again.") };
  }

  revalidatePath("/tutor/dashboard");
  revalidatePath("/tutors");
  return { success: "Your subjects were updated." };
}

/* ---------------------------------------------------------------------------
 * Availability
 * ------------------------------------------------------------------------- */

/** The tutor's profile id, or an error message (a failed lookup is not the same as "no profile"). */
async function getTutorProfileId(
  supabase: DbClient,
  profileId: string,
): Promise<{ id: string | null } | { error: string }> {
  const { data, error } = await supabase
    .from("tutor_profiles")
    .select("id")
    .eq("profile_id", profileId)
    .maybeSingle();
  if (error) return { error: friendlyDatabaseMessage(error, "Unable to load your tutor profile. Please try again.") };
  return { id: data?.id ?? null };
}

export async function createAvailability(
  _previous: TutorFormState,
  formData: FormData,
): Promise<TutorFormState> {
  const { profile, supabase } = await requireRoleClient("tutor");

  const lookup = await getTutorProfileId(supabase, profile.id);
  if ("error" in lookup) return { error: lookup.error };
  const tutorProfileId = lookup.id;
  if (!tutorProfileId) return { error: "Your tutor profile is not ready yet." };

  const parsed = availabilitySchema.safeParse({
    dayDate: formData.get("dayDate"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
    duration: formData.get("duration"),
    sessionMode: formData.get("sessionMode"),
    meetingUrl: formData.get("meetingUrl"),
    location: formData.get("location"),
    subjectId: formData.get("subjectId"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { dayDate, startTime, endTime, duration, sessionMode, meetingUrl, location, subjectId } = parsed.data;
  if (appTimeToDate(dayDate, startTime) <= new Date()) {
    return { error: "Choose a future date and time." };
  }

  // Only the detail that matches the session type is stored.
  const { error } = await supabase.from("availability").insert({
    tutor_profile_id: tutorProfileId,
    subject_id: subjectId ?? null,
    day_date: dayDate,
    start_time: startTime,
    end_time: endTime,
    slot_duration_minutes: duration,
    session_mode: sessionMode,
    meeting_url: sessionMode === "online" ? (meetingUrl ?? null) : null,
    location: sessionMode === "in_person" ? (location ?? null) : null,
  });
  if (error) {
    // 23P01 = exclusion violation: this window overlaps another one of the tutor's windows.
    if (error.code === "23P01") return { error: "This time overlaps another availability window of yours." };
    return { error: friendlyDatabaseMessage(error, "Unable to create availability. Please try again.") };
  }

  revalidatePath("/tutor/dashboard");
  revalidatePath("/tutors", "layout");
  revalidatePath("/student/tutors", "layout");
  return { success: "Availability added and appointment slots generated." };
}

export async function deleteAvailability(
  _previous: AppointmentActionState,
  formData: FormData,
): Promise<AppointmentActionState> {
  const { profile, supabase } = await requireRoleClient("tutor");

  const availabilityId = parseUuid(formData, "availabilityId");
  const lookup = await getTutorProfileId(supabase, profile.id);
  if ("error" in lookup) return { error: lookup.error };
  const tutorProfileId = lookup.id;
  if (!availabilityId || !tutorProfileId) return { error: "This availability window could not be found." };

  const { error } = await supabase
    .from("availability")
    .delete()
    .eq("id", availabilityId)
    .eq("tutor_profile_id", tutorProfileId);
  if (error) return { error: friendlyDatabaseMessage(error, "Unable to remove this availability window.") };

  revalidatePath("/tutor/dashboard");
  revalidatePath("/tutors", "layout");
  revalidatePath("/student/tutors", "layout");
  return { success: "Availability removed." };
}

/* ---------------------------------------------------------------------------
 * Appointments: confirm, complete, no-show, cancel
 * Each one calls a SQL function that checks the caller owns the appointment
 * and that the move is allowed right now (see migration 0008).
 * ------------------------------------------------------------------------- */

type RpcResult = { error: { code: string; message: string } | null };

async function finishAppointmentAction(result: RpcResult, failure: string, success: string): Promise<AppointmentActionState> {
  if (result.error) return { error: friendlyDatabaseMessage(result.error, failure) };
  revalidatePath("/tutor/dashboard");
  return { success };
}

export async function confirmAppointment(_previous: AppointmentActionState, formData: FormData): Promise<AppointmentActionState> {
  const { supabase } = await requireRoleClient("tutor");
  const appointmentId = parseUuid(formData, "appointmentId");
  if (!appointmentId) return { error: "This session could not be found." };
  return finishAppointmentAction(
    await supabase.rpc("confirm_appointment", { p_appointment_id: appointmentId }),
    "We couldn't confirm this session. Please try again.",
    "The session is confirmed.",
  );
}

export async function completeAppointment(_previous: AppointmentActionState, formData: FormData): Promise<AppointmentActionState> {
  const { supabase } = await requireRoleClient("tutor");
  const appointmentId = parseUuid(formData, "appointmentId");
  if (!appointmentId) return { error: "This session could not be found." };
  return finishAppointmentAction(
    await supabase.rpc("complete_appointment", { p_appointment_id: appointmentId }),
    "We couldn't mark this session as completed. Please try again.",
    "The session was marked as completed.",
  );
}

export async function markNoShow(_previous: AppointmentActionState, formData: FormData): Promise<AppointmentActionState> {
  const { supabase } = await requireRoleClient("tutor");
  const appointmentId = parseUuid(formData, "appointmentId");
  if (!appointmentId) return { error: "This session could not be found." };
  return finishAppointmentAction(
    await supabase.rpc("mark_appointment_no_show", { p_appointment_id: appointmentId }),
    "We couldn't update this session. Please try again.",
    "The session was marked as a no-show.",
  );
}

export async function cancelAppointmentAsTutor(
  _previous: AppointmentActionState,
  formData: FormData,
): Promise<AppointmentActionState> {
  const { supabase } = await requireRoleClient("tutor");
  const appointmentId = parseUuid(formData, "appointmentId");
  if (!appointmentId) return { error: "This session could not be found." };

  const reason = cancellationReasonSchema.safeParse(formData.get("reason"));
  if (!reason.success) return { error: "The reason must be 500 characters or fewer." };

  return finishAppointmentAction(
    await supabase.rpc("cancel_appointment", { p_appointment_id: appointmentId, p_reason: reason.data ?? null }),
    "We couldn't cancel this session. Please try again.",
    "The session was cancelled.",
  );
}

/* ---------------------------------------------------------------------------
 * Public profile
 * ------------------------------------------------------------------------- */

export async function updateTutorProfile(
  _previous: TutorFormState,
  formData: FormData,
): Promise<TutorFormState> {
  const { profile, supabase } = await requireRoleClient("tutor");

  const parsed = profileSchema.safeParse({
    headline: formData.get("headline"),
    bio: formData.get("bio"),
  });
  if (!parsed.success) return { error: "Headline must be 150 characters or fewer and bio 2000 or fewer." };

  const { error } = await supabase
    .from("tutor_profiles")
    .update({ headline: parsed.data.headline ?? null, bio: parsed.data.bio ?? null })
    .eq("profile_id", profile.id);
  if (error) return { error: friendlyDatabaseMessage(error, "Unable to update your public profile. Please try again.") };

  revalidatePath("/tutor/dashboard");
  revalidatePath("/tutors", "layout");
  revalidatePath("/student/tutors", "layout");
  return { success: "Your public profile was updated." };
}
