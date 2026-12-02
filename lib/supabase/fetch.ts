/**
 * The fetch used by every server-side Supabase client.
 *
 * - Each request has a time limit, so a stalled connection becomes a clear
 *   error instead of a page that hangs. File uploads get a much longer limit
 *   than ordinary queries: a 5 MB credential cannot travel in a few seconds.
 * - Reads (GET/HEAD) are retried once when the failure is a brief network
 *   blip or a 502/503/504, so a hiccup is invisible to the user. Writes are
 *   never retried here: repeating one could apply it twice.
 * - A timeout is not retried: waiting twice as long would only make the
 *   page slower when the service really is slow.
 */

export const DEFAULT_TIMEOUT_MS = 8_000;
export const STORAGE_TIMEOUT_MS = 60_000;
const RETRY_DELAY_MS = 250;
const TRANSIENT_STATUSES = new Set([502, 503, 504]);

export function timeoutForUrl(url: string): number {
  return url.includes("/storage/v1/") ? STORAGE_TIMEOUT_MS : DEFAULT_TIMEOUT_MS;
}

export function isRetryableMethod(method: string | undefined): boolean {
  const upper = (method ?? "GET").toUpperCase();
  return upper === "GET" || upper === "HEAD";
}

export function isTransientStatus(status: number): boolean {
  return TRANSIENT_STATUSES.has(status);
}

/** True for a deliberate abort or a timeout (as opposed to a dropped connection). */
export function isAbortError(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("name" in error)) return false;
  const { name } = error as { name?: unknown };
  return name === "TimeoutError" || name === "AbortError";
}

function urlOf(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

function methodOf(input: RequestInfo | URL, init?: RequestInit): string | undefined {
  if (init?.method) return init.method;
  return typeof input === "object" && "method" in input ? input.method : undefined;
}

export function createResilientFetch(
  // Looked up at call time (not captured at import), so tests and runtimes can replace the global fetch.
  baseFetch: typeof fetch = (input: RequestInfo | URL, init?: RequestInit) => fetch(input, init),
  options: { retryDelayMs?: number } = {},
): typeof fetch {
  const retryDelayMs = options.retryDelayMs ?? RETRY_DELAY_MS;
  const wait = () => new Promise<void>((resolve) => setTimeout(resolve, retryDelayMs));

  return async function resilientFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const url = urlOf(input);
    const attempts = isRetryableMethod(methodOf(input, init)) ? 2 : 1;

    for (let attempt = 1; ; attempt++) {
      const timeout = AbortSignal.timeout(timeoutForUrl(url));
      const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
      const isLastAttempt = attempt >= attempts;

      try {
        const response = await baseFetch(input, { ...init, signal });
        if (isLastAttempt || !isTransientStatus(response.status)) return response;
        await response.body?.cancel().catch(() => undefined);
      } catch (error) {
        if (isLastAttempt || isAbortError(error)) throw error;
      }
      await wait();
    }
  };
}
