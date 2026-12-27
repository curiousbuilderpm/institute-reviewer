import { describe, expect, it } from "vitest";
import { PARAMETERS, SCORE_LEGEND } from "@/lib/constants";

describe("PARAMETERS (FB-003: what a rating means)", () => {
  it("gives every parameter a 1★ and a 5★ anchor", () => {
    for (const p of PARAMETERS) {
      expect(p.low.length, p.key).toBeGreaterThan(5);
      expect(p.high.length, p.key).toBeGreaterThan(5);
      expect(p.low).not.toEqual(p.high);
    }
  });

  it("never uses a bare label that reads as an amount", () => {
    const amountLike = ["Fees", "Admissions", "Staff", "Transport", "Safety", "Inclusion", "Academics", "Responsiveness"];
    for (const p of PARAMETERS) expect(amountLike, p.key).not.toContain(p.short);
  });

  it("states that higher is always better", () => {
    expect(SCORE_LEGEND).toMatch(/higher is always better/i);
  });
});
