import { describe, expect, it } from "vitest";
import { diffIds } from "@/lib/utils/id-diff";

describe("diffIds", () => {
  it("lists what to add and what to remove", () => {
    expect(diffIds(["a", "b"], ["b", "c"])).toEqual({ toAdd: ["c"], toRemove: ["a"] });
  });

  it("changes nothing when the selection is the same", () => {
    expect(diffIds(["a", "b"], ["b", "a"])).toEqual({ toAdd: [], toRemove: [] });
  });

  it("adds everything for a first selection and removes everything when cleared", () => {
    expect(diffIds([], ["a", "b"])).toEqual({ toAdd: ["a", "b"], toRemove: [] });
    expect(diffIds(["a", "b"], [])).toEqual({ toAdd: [], toRemove: ["a", "b"] });
  });

  it("ignores duplicates in the new selection", () => {
    expect(diffIds([], ["a", "a"])).toEqual({ toAdd: ["a"], toRemove: [] });
  });
});
