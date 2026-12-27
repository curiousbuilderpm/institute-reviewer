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
