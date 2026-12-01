import { describe, expect, it } from "vitest";
import { CONNECTION_MESSAGE, isAuthServiceUnavailable, isConnectionFailure } from "@/lib/utils/connection";
import { friendlyDatabaseMessage } from "@/lib/utils/db-errors";

describe("isAuthServiceUnavailable", () => {
  it("is true for a network failure or an outage", () => {
    expect(isAuthServiceUnavailable({ name: "AuthRetryableFetchError", status: 0 })).toBe(true);
    expect(isAuthServiceUnavailable({ status: 0 })).toBe(true);
    expect(isAuthServiceUnavailable({ status: 502 })).toBe(true);
    expect(isAuthServiceUnavailable({ status: 500 })).toBe(true);
  });

  it("is false for a normal refusal such as wrong credentials", () => {
    expect(isAuthServiceUnavailable({ name: "AuthApiError", status: 400 })).toBe(false);
    expect(isAuthServiceUnavailable({ status: 422 })).toBe(false);
    expect(isAuthServiceUnavailable({})).toBe(false);
    expect(isAuthServiceUnavailable(null)).toBe(false);
    expect(isAuthServiceUnavailable(undefined)).toBe(false);
  });
});

describe("isConnectionFailure", () => {
  it("recognises a request that never completed", () => {
    expect(isConnectionFailure({ code: "", message: "TypeError: fetch failed" })).toBe(true);
    expect(isConnectionFailure({ code: "", message: "TimeoutError: The operation was aborted due to timeout" })).toBe(true);
    expect(isConnectionFailure({ message: "Failed to fetch" })).toBe(true);
  });

  it("ignores errors the database itself returned", () => {
    expect(isConnectionFailure({ code: "P0001", message: "This slot is no longer available." })).toBe(false);
    expect(isConnectionFailure({ code: "23505", message: "duplicate key value" })).toBe(false);
    expect(isConnectionFailure({ code: "", message: "something unrelated" })).toBe(false);
    expect(isConnectionFailure(null)).toBe(false);
  });

  it("is what friendlyDatabaseMessage shows when the connection fails", () => {
    expect(friendlyDatabaseMessage({ code: "", message: "TypeError: fetch failed" }, "Try again.")).toBe(CONNECTION_MESSAGE);
    expect(friendlyDatabaseMessage({ code: "23505", message: "duplicate" }, "Try again.")).toBe("Try again.");
  });
});
