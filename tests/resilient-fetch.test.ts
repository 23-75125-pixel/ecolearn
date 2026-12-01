import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_TIMEOUT_MS,
  STORAGE_TIMEOUT_MS,
  createResilientFetch,
  isAbortError,
  isRetryableMethod,
  isTransientStatus,
  timeoutForUrl,
} from "@/lib/supabase/fetch";

const URL_REST = "https://x.supabase.co/rest/v1/profiles?select=id";

function okResponse(status = 200) {
  return new Response("{}", { status });
}

describe("request policy", () => {
  it("gives file uploads far more time than ordinary queries", () => {
    expect(timeoutForUrl("https://x.supabase.co/storage/v1/object/tutor-credentials/a.pdf")).toBe(STORAGE_TIMEOUT_MS);
    expect(timeoutForUrl(URL_REST)).toBe(DEFAULT_TIMEOUT_MS);
    expect(STORAGE_TIMEOUT_MS).toBeGreaterThan(DEFAULT_TIMEOUT_MS);
  });

  it("only retries reads", () => {
    expect(isRetryableMethod(undefined)).toBe(true);
    expect(isRetryableMethod("get")).toBe(true);
    expect(isRetryableMethod("HEAD")).toBe(true);
    expect(isRetryableMethod("POST")).toBe(false);
    expect(isRetryableMethod("PATCH")).toBe(false);
    expect(isRetryableMethod("DELETE")).toBe(false);
  });

  it("treats only gateway-style statuses as brief outages", () => {
    expect(isTransientStatus(502)).toBe(true);
    expect(isTransientStatus(503)).toBe(true);
    expect(isTransientStatus(504)).toBe(true);
    expect(isTransientStatus(500)).toBe(false);
    expect(isTransientStatus(404)).toBe(false);
  });

  it("recognises timeouts and aborts", () => {
    expect(isAbortError({ name: "TimeoutError" })).toBe(true);
    expect(isAbortError({ name: "AbortError" })).toBe(true);
    expect(isAbortError(new TypeError("fetch failed"))).toBe(false);
    expect(isAbortError(null)).toBe(false);
  });
});

describe("createResilientFetch", () => {
  it("retries a read once after a dropped connection", async () => {
    const base = vi.fn()
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(okResponse());
    const resilient = createResilientFetch(base as unknown as typeof fetch, { retryDelayMs: 0 });

    const response = await resilient(URL_REST);

    expect(response.status).toBe(200);
    expect(base).toHaveBeenCalledTimes(2);
  });

  it("retries a read once after a 503, then returns the answer", async () => {
    const base = vi.fn().mockResolvedValueOnce(okResponse(503)).mockResolvedValueOnce(okResponse(200));
    const resilient = createResilientFetch(base as unknown as typeof fetch, { retryDelayMs: 0 });

    expect((await resilient(URL_REST)).status).toBe(200);
    expect(base).toHaveBeenCalledTimes(2);
  });

  it("gives up after one retry and returns the last answer", async () => {
    const base = vi.fn().mockResolvedValue(okResponse(503));
    const resilient = createResilientFetch(base as unknown as typeof fetch, { retryDelayMs: 0 });

    expect((await resilient(URL_REST)).status).toBe(503);
    expect(base).toHaveBeenCalledTimes(2);
  });

  it("never retries a write, so nothing is applied twice", async () => {
    const failure = new TypeError("fetch failed");
    const base = vi.fn().mockRejectedValue(failure);
    const resilient = createResilientFetch(base as unknown as typeof fetch, { retryDelayMs: 0 });

    await expect(resilient(URL_REST, { method: "POST", body: "{}" })).rejects.toBe(failure);
    expect(base).toHaveBeenCalledTimes(1);
  });

  it("does not retry a timeout", async () => {
    const timeout = Object.assign(new Error("timed out"), { name: "TimeoutError" });
    const base = vi.fn().mockRejectedValue(timeout);
    const resilient = createResilientFetch(base as unknown as typeof fetch, { retryDelayMs: 0 });

    await expect(resilient(URL_REST)).rejects.toBe(timeout);
    expect(base).toHaveBeenCalledTimes(1);
  });

  it("does not retry an ordinary error status", async () => {
    const base = vi.fn().mockResolvedValue(okResponse(404));
    const resilient = createResilientFetch(base as unknown as typeof fetch, { retryDelayMs: 0 });

    expect((await resilient(URL_REST)).status).toBe(404);
    expect(base).toHaveBeenCalledTimes(1);
  });

  it("passes an abort signal to every request", async () => {
    const base = vi.fn().mockResolvedValue(okResponse());
    const resilient = createResilientFetch(base as unknown as typeof fetch, { retryDelayMs: 0 });

    await resilient(URL_REST);

    const init = base.mock.calls[0][1] as RequestInit;
    expect(init.signal instanceof AbortSignal).toBe(true);
  });
});
