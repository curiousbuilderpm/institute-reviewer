import { describe, expect, it } from "vitest";
import { directoryQuerySchema, maskPhone, normalizeIndianMobile, reviewInputSchema } from "@/lib/validation";

describe("normalizeIndianMobile", () => {
  it.each(["9876543210", "98765 43210", "+91 98765-43210", "09876543210", "919876543210"])("accepts %s", (v) => {
    expect(normalizeIndianMobile(v)).toBe("+919876543210");
  });
  it.each(["12345", "5876543210", "98765432101"])("rejects %s", (v) => {
    expect(normalizeIndianMobile(v)).toBeNull();
  });
  it("masks for display", () => {
    expect(maskPhone("+919876543210")).toBe("+91 98•••••210");
  });
});

const valid = {
  institutionId: "4f9a2b8e-1c3d-4e5f-8a9b-0c1d2e3f4a5b",
  overallRating: 4,
  wouldRecommend: true,
  stage: "primary",
  title: "Good school",
  summary: "Caring teachers and a safe campus overall.",
  ratings: { fees: 3 },
  attestGenuine: true,
  attestNoNames: true,
};

describe("reviewInputSchema", () => {
  it("accepts the minimal baseline", () => {
    expect(reviewInputSchema.safeParse({ ...valid, ratings: {} }).success).toBe(true);
  });
  it("rejects unknown parameters and out-of-range scores", () => {
    expect(reviewInputSchema.safeParse({ ...valid, ratings: { vibes: 5 } }).success).toBe(false);
    expect(reviewInputSchema.safeParse({ ...valid, ratings: { fees: 6 } }).success).toBe(false);
  });
  it("requires both attestations", () => {
    expect(reviewInputSchema.safeParse({ ...valid, attestNoNames: false }).success).toBe(false);
  });
  it("rejects unexpected fields (no mass assignment)", () => {
    expect(reviewInputSchema.safeParse({ ...valid, status: "approved" }).success).toBe(false);
  });
  it("accepts an optional comment per rated topic and drops blank ones (FB-005)", () => {
    const r = reviewInputSchema.safeParse({ ...valid, ratings: { fees: 2 }, ratingComments: { fees: " Hikes every term ", safety: "" } });
    expect(r.success).toBe(true);
    expect(r.data?.ratingComments).toEqual({ fees: "Hikes every term" });
  });
  it("rejects a topic comment without a rating, or over 280 chars (FB-005)", () => {
    expect(reviewInputSchema.safeParse({ ...valid, ratings: {}, ratingComments: { fees: "Too high" } }).success).toBe(false);
    expect(reviewInputSchema.safeParse({ ...valid, ratings: { fees: 2 }, ratingComments: { fees: "x".repeat(281) } }).success).toBe(false);
  });
});

describe("directoryQuerySchema age (FB-001)", () => {
  it("accepts half-year ages and ignores junk", () => {
    expect(directoryQuerySchema.parse({ age: "2.5" }).age).toBe(2.5);
    expect(directoryQuerySchema.parse({ age: "" }).age).toBeUndefined();
    expect(directoryQuerySchema.parse({ age: "abc" }).age).toBeUndefined();
    expect(directoryQuerySchema.parse({ age: "2.3" }).age).toBeUndefined();
    expect(directoryQuerySchema.parse({}).age).toBeUndefined();
  });
});

describe("directoryQuerySchema", () => {
  it("drops junk instead of throwing", () => {
    const q = directoryQuerySchema.parse({ city: "atlantis", type: "college", params: "fees,hack,safety", page: "-3" });
    expect(q.city).toBeUndefined();
    expect(q.type).toBeUndefined();
    expect(q.params).toEqual(["fees", "safety"]);
    expect(q.page).toBeUndefined();
  });
});
