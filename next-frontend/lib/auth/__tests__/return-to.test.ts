import { describe, expect, it } from "vitest";

import { safeReturnTo } from "@/lib/auth/return-to";

describe("safeReturnTo", () => {
  it("keeps a same-origin relative path", () => {
    expect(safeReturnTo("/upload")).toBe("/upload");
    expect(safeReturnTo("/upload?a=1#b")).toBe("/upload?a=1#b");
  });

  it.each([
    ["absolute", "https://evil.example/upload"],
    ["protocol-relative", "//evil.example"],
    ["backslash", "/\\evil.example"],
    ["tab before the second slash", "/\t/evil.example"],
    ["scheme", "javascript:alert(1)"],
    ["empty", ""],
    ["missing", null],
  ])("falls back to / for a %s value", (_label, value) => {
    expect(safeReturnTo(value)).toBe("/");
  });
});
