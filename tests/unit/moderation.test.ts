import { describe, expect, it } from "vitest";
import { isDisposableEmail, maskProfanity, redactPii, screen } from "@/lib/moderation";

describe("redactPii", () => {
  it.each([
    ["call 98765 43210 now", "phone"],
    ["call +91-98765-43210", "phone"],
    ["mail me at parent@gmail.com", "email"],
    ["aadhaar 2345 6789 0123", "aadhaar"],
    ["PAN ABCDE1234F", "pan"],
    ["see https://example.com/x", "url"],
  ])("removes %s", (input, kind) => {
    const { text, found } = redactPii(input);
    expect(found).toContain(kind);
    expect(text).toContain(`[${kind} removed]`);
  });

  it("leaves ordinary numbers alone", () => {
    expect(redactPii("Fees rose 12% to 1,20,000 in 2025").found).toEqual([]);
  });
});

describe("screen", () => {
  it("flags allegations and named individuals for priority review", () => {
    const r = screen({ summary: "Mrs Sharma slapped a child and the school asked for a donation" });
    expect(r.needsPriorityReview).toBe(true);
    expect(r.flags.risk).toEqual(expect.arrayContaining(["names-individual", "slapped", "donation"]));
  });

  it("passes a clean review", () => {
    const r = screen({ summary: "Teachers are caring and the campus is clean.", pros: "Great library" });
    expect(r.needsPriorityReview).toBe(false);
  });

  it("masks profanity but keeps the review", () => {
    expect(maskProfanity("this is shit")).toBe("this is s***");
  });
});

describe("isDisposableEmail", () => {
  it("blocks throwaway domains incl. subdomains", () => {
    expect(isDisposableEmail("a@mailinator.com")).toBe(true);
    expect(isDisposableEmail("a@x.yopmail.com")).toBe(true);
    expect(isDisposableEmail("a@gmail.com")).toBe(false);
  });
});
