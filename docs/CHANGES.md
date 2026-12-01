# What changed in this version

## Bugs fixed

| Problem | Cause | Fix |
|---|---|---|
| "Book session" always showed *Notes must be 1000 characters or fewer.* | The booking form has no notes field; `formData.get("notes")` returned `null` and the validator treated `null` as a real value. | `emptyToUndefined` treats a missing field as "not provided"; the form now has an optional note box; unit tests added. |
| Guests got a blank 503 page on `/student`, `/tutor`, `/admin` | The proxy treated "no session" as an auth outage. | A missing session is a guest (redirect to Login); only an unreachable auth service returns 503. |
| Signed-in users could still open the landing page, footer, Login, Register | The proxy only matched four paths. | One access function (`lib/auth/access.ts`) covers every route; signed-in users are sent to their own dashboard. |
| The tutor's dashboard never listed appointments | `appointments` points at `profiles` twice; the embed was ambiguous (PostgREST error PGRST201) and the error was swallowed. | The query names the foreign key; errors now show a message instead of an empty list. |
| Admin review queue and metrics could fail the same way | Same ambiguity on `tutor_applications`. | Foreign key named in every embed. |
| Admin dashboard constants were exported from a page file | Next.js pages may only export page fields. | Moved to `lib/constants/admin-metrics.ts`. |
| Login needed an extra "OK" click | The redirect waited for a dialog. | Sign-in redirects on the server. |
| Cancelling and removing availability failed silently | Errors were ignored. | Every action returns a clear message. |
| An availability window could only hold one session | The validator forced the session length to equal the window. | Choose a session length; the window makes several slots. |
| Deleting a window with appointments gave a raw database error | Foreign key with no friendly check. | A guard explains why. |
| Admins could approve an application the tutor was still revising | No status check. | Only `pending` / `under_review` applications can be decided. |
| A date test passed only in the Philippines | It used `getHours()`. | Tests compare real moments. |
| Sessions had no meeting details, and tutors could not confirm, complete or cancel | Not built. | See `docs/ARCHITECTURE.md` section 9. |

## Structure

- `lib/auth/access.ts`, `lib/constants/roles.ts`: the access rules, in one place.
- `components/layout/role-shell.tsx`: one frame for the student, tutor and admin sections (three copies before).
- `lib/queries/*`: data loading, separate from pages.
- `lib/appointments/*`: appointment rules and view model, shared by student and tutor.
- `lib/utils/db-errors.ts`: one rule for which database messages are shown to people.
- Admin metric lists: one data function and one page (386 lines of mixed JSX and queries before).
- Removed unused code: `showcase-marquee.tsx`, the unused marquee CSS and the old custom time picker.

## Tests

- Vitest: 139 tests (access matrix for every role, appointment rules, validation, error messages).
- SQL: 25 checks in `supabase/tests/session_flow.test.sql`.
- Selenium: 98 tests in `selenium_tests/`, rewritten so each test asserts the behaviour its requirement describes (the old suite contained tests with no assertions, assertions inside `try/except: pass`, and checks that could never fail).

## Test tooling update
- Selenium: replaced stale `HeroBookingPreviewTests` (removed hero preview) with `HeroTests`.
- Added `api-tests/` + `vitest.api.config.ts` + `npm run test:api` (API/RLS tests, derived from migrations 0002/0004/0008). Not yet executed against a live project.
- Added opt-in `api` CI job; documented in testing.md and README.md.

## Reliability, usability and security pass
Network: `lib/supabase/fetch.ts` (timeouts by service, one retry for safe reads), error boundaries (`app/error.tsx`, `app/global-error.tsx`, per-role `error.tsx`), loading skeletons (`loading.tsx`), friendly 404, offline banner.
Tutor: dashboard queries throw on failure instead of showing a false "start application" form; application lookup no longer treats an error as "none" (prevented duplicate-insert attempts); subjects saved add-then-remove; orphaned credential uploads cleaned up; independent queries run in parallel; availability removal confirms.
Admin: review queue first, in-page navigation, failed counts shown as "-" not 0, timezone-correct dates, pending guards on Approve/Reject, consistent alerts in the subject manager.
Student/public: tutor directory, profile and open-time queries throw on failure (no false "not found" / "no times"); directory distinguishes "no tutors yet" from "no match"; long names wrap.
Auth: network failures are reported as such; rate-limit messages; sign-in profile lookup failure handled; typed values kept after a failed attempt.
Dialogs: Escape closes, focus moves in and returns, Tab stays inside, page scroll locked, panel fits small screens.
Tests: 22 new Vitest cases, 7 new Selenium cases (see testing.md section 9).

## Fix: a tutor could not remove an availability window
Cause (database, `availability_before_delete`): (1) a request the tutor never confirmed stays `scheduled` after its time
passes; the app shows it as "Not confirmed in time" with no Cancel button (and `cancel_appointment` refuses a session that
already started), yet it counted as an "active appointment" and locked the window forever; (2) ANY appointment, even a
cancelled one, blocked removal ("appointment history") because `appointments.slot_id` has no ON DELETE action.
Fix: migration `0011_removable_availability.sql`. Only a scheduled/confirmed session that is still ahead blocks removal;
unbooked slots are deleted; slots that carry history are kept and detached (`ON DELETE SET NULL`) and can never be booked again;
the one-slot-per-start-time rule applies only to slots that still belong to a window, so a time can be offered again;
the slot generator no longer tries to delete reopened slots that carry history. No appointment or history row is deleted.
Test: `supabase/tests/session_flow.test.sql` replaced the check that required the old behaviour and added the cases above.
**Not executed** (no PostgreSQL available when this was written): run `npm run test:db` on a copy before production.
