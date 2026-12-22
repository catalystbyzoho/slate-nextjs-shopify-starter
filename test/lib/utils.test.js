import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

describe("cn", () => {
  it("merges conflicting Tailwind utility classes", () => {
    expect(cn("h-9 px-3", "h-10")).toBe("px-3 h-10");
    expect(cn("p-4 text-sm", "p-2")).toBe("text-sm p-2");
  });

  it("handles conditional, array, and falsy inputs", () => {
    expect(cn("base", false && "hidden", null, undefined, ["a", "b"])).toBe(
      "base a b"
    );
    expect(cn({ active: true, disabled: false })).toBe("active");
  });
});
