/**
 * Tells "the service could not be reached" apart from "the service said no".
 * The first is shown as a connection problem, so people retry instead of
 * resetting a perfectly good password or re-entering correct details.
 */

export const CONNECTION_MESSAGE =
  "We couldn't reach the server. Please check your connection and try again.";

/** An error from Supabase Auth: a network failure has status 0, an outage 5xx. */
export function isAuthServiceUnavailable(
  error: { name?: string; status?: number } | null | undefined,
): boolean {
  if (!error) return false;
  if (error.name === "AuthRetryableFetchError") return true;
  const status = error.status ?? -1;
  return status === 0 || status >= 500;
}

const CONNECTION_TEXT = /fetch failed|failed to fetch|networkerror|timeouterror|aborterror|timed? ?out|econnreset|econnrefused|enotfound|etimedout|socket hang up/i;

/**
 * An error from the database client. When the request never completed, the
 * client reports an empty error code and the underlying network message.
 */
export function isConnectionFailure(error: { code?: string | null; message?: string | null } | null | undefined): boolean {
  if (!error) return false;
  if (error.code) return false;
  return CONNECTION_TEXT.test(error.message ?? "");
}
