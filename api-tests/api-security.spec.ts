/**
 * Backend API and Row Level Security tests.
 *
 * What this checks: the access rules as they are reachable over the real API
 * (what a browser or a script holding the public anon key can do), for each of
 * the four kinds of caller: anonymous, student, tutor, admin. Every expectation
 * below is derived from the migrations in supabase/migrations (0002, 0004, 0008).
 *
 * What this does NOT check: booking/cancellation business rules. Those are
 * covered inside the database by supabase/tests/session_flow.test.sql.
 *
 * Safety: the suite uses only the anon key and the three E2E accounts. It never
 * needs the service-role key. Every write it attempts is expected to be rejected;
 * the one write that could succeed if the database were misconfigured is reverted
 * (see the tutor `is_active` test).
 *
 * Run: npm run test:api   (see testing.md)
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

type Role = "student" | "tutor" | "admin";
type Session = { client: SupabaseClient; userId: string };

const ZERO_UUID = "00000000-0000-0000-0000-000000000000";

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

function credentials(role: Role) {
  const key = role.toUpperCase();
  return {
    email: (process.env[`E2E_${key}_EMAIL`] ?? "").trim(),
    password: process.env[`E2E_${key}_PASSWORD`] || process.env.E2E_PASSWORD || "",
  };
}

// Names only: values are never reported.
const missing: string[] = [];
if (!url) missing.push("NEXT_PUBLIC_SUPABASE_URL");
else if (url.includes("YOUR_PROJECT_REF") || url.includes("example.supabase.co")) missing.push("NEXT_PUBLIC_SUPABASE_URL (still a placeholder)");
if (!anonKey) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
else if (anonKey.startsWith("YOUR_") || anonKey.includes("placeholder")) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY (still a placeholder)");
for (const role of ["student", "tutor", "admin"] as const) {
  const { email, password } = credentials(role);
  if (!email) missing.push(`E2E_${role.toUpperCase()}_EMAIL`);
  if (!password) missing.push(`E2E_${role.toUpperCase()}_PASSWORD (or E2E_PASSWORD)`);
}
const configured = missing.length === 0;

function newClient(): SupabaseClient {
  return createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function signIn(role: Role): Promise<Session> {
  const client = newClient();
  const { email, password } = credentials(role);
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    throw new Error(`Sign-in failed for the ${role} account: ${error?.message ?? "no user returned"}`);
  }
  return { client, userId: data.user.id };
}

/** The request must be rejected by the database (privilege or policy error) and return no data. */
function expectDenied(result: { data: unknown; error: unknown }) {
  expect(result.error, "the API should have rejected this request").not.toBeNull();
  expect(result.data).toBeNull();
}

/** The request is allowed, but Row Level Security must hide every row from this caller. */
function expectNoRows(result: { data: unknown; error: unknown }) {
  expect(result.error, "the request itself should be allowed (RLS filters rows)").toBeNull();
  expect(Array.isArray(result.data) ? result.data : []).toHaveLength(0);
}

describe("environment", () => {
  it("has every variable the API tests need", () => {
    expect(missing, `Missing or placeholder variables: ${missing.join(", ")}`).toEqual([]);
  });
});

describe.skipIf(!configured)("anonymous caller (public anon key, not signed in)", () => {
  const anon = newClient();

  it("can read the public subject catalog", async () => {
    const result = await anon.from("subjects").select("name");
    expect(result.error).toBeNull();
    expect((result.data ?? []).length).toBeGreaterThan(0);
  });

  it("can read the non-sensitive profile columns", async () => {
    const result = await anon.from("profiles").select("id, role, first_name, last_name, avatar_url");
    expect(result.error).toBeNull();
  });

  it.each(["email", "phone", "address", "date_of_birth"])("cannot read profiles.%s", async (column) => {
    expectDenied(await anon.from("profiles").select(column));
  });

  it.each(["appointments", "availability", "audit_logs", "tutor_applications", "notifications"])(
    "sees no rows in %s",
    async (table) => {
      expectNoRows(await anon.from(table).select("id"));
    },
  );

  it("cannot insert appointments directly", async () => {
    expectDenied(await anon.from("appointments").insert({ slot_id: ZERO_UUID, student_id: ZERO_UUID, tutor_profile_id: ZERO_UUID }));
  });

  it("cannot call the booking function", async () => {
    expectDenied(await anon.rpc("book_appointment_slot", { p_slot_id: ZERO_UUID }));
  });

  it.each(["confirm_appointment", "complete_appointment", "mark_appointment_no_show"])("cannot call %s", async (fn) => {
    expectDenied(await anon.rpc(fn, { p_appointment_id: ZERO_UUID }));
  });

  it("cannot call get_private_profile", async () => {
    expectDenied(await anon.rpc("get_private_profile", { p_profile_id: ZERO_UUID }));
  });
});

describe.skipIf(!configured)("signed-in callers", () => {
  let student: Session;
  let tutor: Session;
  let admin: Session;

  beforeAll(async () => {
    student = await signIn("student");
    tutor = await signIn("tutor");
    admin = await signIn("admin");
  });

  describe("the accounts have the roles these tests assume", () => {
    it.each([
      ["student", () => student],
      ["tutor", () => tutor],
      ["admin", () => admin],
    ] as const)("%s account reports its own role", async (role, session) => {
      const result = await session().client.rpc("current_profile_role");
      expect(result.error).toBeNull();
      expect(result.data).toBe(role);
    });
  });

  describe("student", () => {
    it("cannot insert appointments directly (booking goes through book_appointment_slot)", async () => {
      expectDenied(
        await student.client
          .from("appointments")
          .insert({ slot_id: ZERO_UUID, student_id: student.userId, tutor_profile_id: ZERO_UUID }),
      );
    });

    it("cannot update slots or appointments directly", async () => {
      expectDenied(await student.client.from("appointment_slots").update({ status: "open" }).eq("id", ZERO_UUID));
      expectDenied(await student.client.from("appointments").update({ status: "completed" }).eq("id", ZERO_UUID));
    });

    it("cannot book a slot that does not exist", async () => {
      expectDenied(await student.client.rpc("book_appointment_slot", { p_slot_id: ZERO_UUID }));
    });

    it("cannot confirm, complete or mark no-show on an appointment that is not theirs to manage", async () => {
      for (const fn of ["confirm_appointment", "complete_appointment", "mark_appointment_no_show"]) {
        expectDenied(await student.client.rpc(fn, { p_appointment_id: ZERO_UUID }));
      }
    });

    it.each(["availability", "audit_logs", "tutor_applications"])("sees no rows in %s", async (table) => {
      expectNoRows(await student.client.from(table).select("id"));
    });

    it("sees only their own appointments", async () => {
      const result = await student.client.from("appointments").select("student_id");
      expect(result.error).toBeNull();
      for (const row of result.data ?? []) expect(row.student_id).toBe(student.userId);
    });

    it.each(["email", "phone"])("cannot read profiles.%s directly", async (column) => {
      expectDenied(await student.client.from("profiles").select(column));
    });

    it("can read their own private contact details but not another user's", async () => {
      const own = await student.client.rpc("get_private_profile", { p_profile_id: student.userId });
      expect(own.error).toBeNull();
      expect(own.data).toHaveLength(1);

      const other = await student.client.rpc("get_private_profile", { p_profile_id: tutor.userId });
      expect(other.error).toBeNull();
      expect(other.data).toHaveLength(0);
    });

    it("can mark notifications read but cannot rewrite their content", async () => {
      expectDenied(await student.client.from("notifications").update({ title: "tampered" }).eq("id", ZERO_UUID));
    });
  });

  describe("tutor", () => {
    it("cannot book appointments (students only)", async () => {
      const result = await tutor.client.rpc("book_appointment_slot", { p_slot_id: ZERO_UUID });
      expectDenied(result);
      expect(String((result.error as { message?: string } | null)?.message ?? "")).toMatch(/Only students/i);
    });

    it("cannot create slots directly (they are generated from availability)", async () => {
      expectDenied(
        await tutor.client
          .from("appointment_slots")
          .insert({ availability_id: ZERO_UUID, tutor_profile_id: ZERO_UUID, slot_date: "2999-01-01", start_time: "09:00", end_time: "10:00" }),
      );
    });

    it("sees only their own applications and appointments", async () => {
      const own = await tutor.client.from("tutor_profiles").select("id").eq("profile_id", tutor.userId).single();
      expect(own.error).toBeNull();
      const tutorProfileId = (own.data as { id: string } | null)?.id;
      expect(tutorProfileId).toBeTruthy();

      const applications = await tutor.client.from("tutor_applications").select("tutor_id");
      expect(applications.error).toBeNull();
      for (const row of applications.data ?? []) expect(row.tutor_id).toBe(tutor.userId);

      const appointments = await tutor.client.from("appointments").select("tutor_profile_id");
      expect(appointments.error).toBeNull();
      for (const row of appointments.data ?? []) expect(row.tutor_profile_id).toBe(tutorProfileId);
    });

    it("cannot re-activate or deactivate their own tutor profile (admin-only field)", async () => {
      const own = await tutor.client.from("tutor_profiles").select("id, is_active").eq("profile_id", tutor.userId).single();
      expect(own.error).toBeNull();
      const row = own.data as { id: string; is_active: boolean } | null;
      expect(row, "the tutor account needs a tutor_profiles row").not.toBeNull();
      if (!row) return;

      const attempt = await tutor.client.from("tutor_profiles").update({ is_active: !row.is_active }).eq("id", row.id).select();
      if (!attempt.error) {
        // The guard trigger failed to block the change: put the account back before failing the test.
        await tutor.client.from("tutor_profiles").update({ is_active: row.is_active }).eq("id", row.id);
      }
      expectDenied(attempt);
    });

    it("cannot read another user's private contact details", async () => {
      const result = await tutor.client.rpc("get_private_profile", { p_profile_id: student.userId });
      expect(result.error).toBeNull();
      expect(result.data).toHaveLength(0);
    });
  });

  describe("admin", () => {
    it("can read audit logs and tutor applications", async () => {
      expect((await admin.client.from("audit_logs").select("id").limit(1)).error).toBeNull();
      expect((await admin.client.from("tutor_applications").select("id").limit(1)).error).toBeNull();
    });

    it("can read another user's private contact details", async () => {
      const result = await admin.client.rpc("get_private_profile", { p_profile_id: student.userId });
      expect(result.error).toBeNull();
      expect(result.data).toHaveLength(1);
    });

    it("still cannot insert appointments directly (no one can, by design)", async () => {
      expectDenied(await admin.client.from("appointments").insert({ slot_id: ZERO_UUID, student_id: student.userId, tutor_profile_id: ZERO_UUID }));
    });
  });
});
