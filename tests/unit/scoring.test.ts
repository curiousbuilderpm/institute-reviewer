import { describe, expect, it } from "vitest";
import { bayesian, countThemes, PRIOR_MEAN, weightedScore } from "@/lib/scoring";

describe("bayesian", () => {
  it("pulls small samples toward the prior", () => {
    expect(bayesian(5, 1)).toBeLessThan(4.5);
    expect(bayesian(4.6, 40)).toBeGreaterThan(bayesian(5, 1));
  });
  it("returns the prior with no data", () => {
    expect(bayesian(0, 0)).toBe(PRIOR_MEAN);
  });
});

describe("weightedScore", () => {
  const aggs = { overall: { avg: 4.5, count: 10 }, fees: { avg: 2, count: 10 }, safety: { avg: 5, count: 10 } };
  it("ranks on selected parameters only", () => {
    const feeFocused = weightedScore(aggs, ["fees"]).score!;
    const safetyFocused = weightedScore(aggs, ["safety"]).score!;
    expect(safetyFocused).toBeGreaterThan(feeFocused);
  });
  it("reports coverage and null when nothing is rated", () => {
    expect(weightedScore(aggs, ["fees", "transport"]).coverage).toBe(0.5);
    expect(weightedScore({}, ["fees"]).score).toBeNull();
  });
});

describe("countThemes", () => {
  it("counts each theme once per text", () => {
    const t = countThemes(["Teachers are great, teacher ratio good", "Bus is late", null]);
    expect(t.find((x) => x.key === "teachers")?.count).toBe(1);
    expect(t.find((x) => x.key === "transport")?.count).toBe(1);
  });
});
