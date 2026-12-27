import { describe, expect, it } from "vitest";
import { engagementScore, initials, linkHost, timeAgo } from "@/lib/guild/format";
import { guildPostSchema, guildQuerySchema, guildReportSchema, parseTags } from "@/lib/guild/validation";

const base = { title: "Hello Guild", body: "A first post", displayName: "Asha T." };
const INST = "0b6f1c2e-9a51-4d1e-8a0f-3f9a2b7c1d10";

describe("parseTags", () => {
  it("normalises, dedupes and caps at 5", () => {
    expect(parseTags("#Maths, physics , Class 10, maths, x, a-b, c-d, e-f")).toEqual([
      "maths",
      "physics",
      "class-10",
      "a-b",
      "c-d",
    ]);
  });
  it("strips symbols and accepts arrays", () => {
    expect(parseTags(["C++!", "##IB"])).toEqual(["ib"]);
  });
  it("handles empty input", () => {
    expect(parseTags(undefined)).toEqual([]);
    expect(parseTags("")).toEqual([]);
  });
});

describe("guildPostSchema", () => {
  it("accepts a discussion with no metadata", () => {
    const r = guildPostSchema.safeParse({ ...base, postType: "discussion" });
    expect(r.success).toBe(true);
  });

  it("requires a role on job posts and applies defaults", () => {
    expect(guildPostSchema.safeParse({ ...base, postType: "job", metadata: {} }).success).toBe(false);
    const ok = guildPostSchema.parse({ ...base, postType: "job", metadata: { role: "Art Teacher", salary: "" } });
    expect(ok.metadata).toMatchObject({ role: "Art Teacher", employment: "full_time" });
    expect(ok.metadata.salary).toBeUndefined();
  });

  it("requires subjects on tuition and validates the mode", () => {
    expect(guildPostSchema.safeParse({ ...base, postType: "tuition", metadata: { mode: "online" } }).success).toBe(
      false,
    );
    expect(
      guildPostSchema.safeParse({ ...base, postType: "tuition", metadata: { subjects: "Physics", mode: "teleport" } })
        .success,
    ).toBe(false);
    expect(
      guildPostSchema.safeParse({ ...base, postType: "tuition", metadata: { subjects: "Physics", mode: "online" } })
        .success,
    ).toBe(true);
  });

  it("institute ads must name the institute (ratings cross-link)", () => {
    const r = guildPostSchema.safeParse({ ...base, postType: "institute_ad" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["institutionId"]);
    expect(
      guildPostSchema.safeParse({
        ...base,
        postType: "institute_ad",
        institutionId: INST,
        metadata: { eventDate: "2027-01-18" },
      }).success,
    ).toBe(true);
    expect(
      guildPostSchema.safeParse({
        ...base,
        postType: "institute_ad",
        institutionId: INST,
        metadata: { eventDate: "18/01/2027" },
      }).success,
    ).toBe(false);
  });

  it("club updates need a known club", () => {
    expect(guildPostSchema.safeParse({ ...base, postType: "club_update" }).success).toBe(false);
    expect(guildPostSchema.safeParse({ ...base, postType: "club_update", clubSlug: "chess-mafia" }).success).toBe(
      false,
    );
    expect(guildPostSchema.safeParse({ ...base, postType: "club_update", clubSlug: "book-club" }).success).toBe(true);
  });

  it("persona is optional and never required", () => {
    expect(guildPostSchema.safeParse({ ...base, postType: "discussion", roleTag: "" }).success).toBe(true);
    expect(guildPostSchema.safeParse({ ...base, postType: "discussion", roleTag: "principal" }).success).toBe(false);
  });

  it("rejects non-http links and unknown fields", () => {
    expect(guildPostSchema.safeParse({ ...base, postType: "discussion", linkUrl: "javascript:alert(1)" }).success).toBe(
      false,
    );
    expect(
      guildPostSchema.safeParse({ ...base, postType: "discussion", linkUrl: "https://example.org/a" }).success,
    ).toBe(true);
    expect(guildPostSchema.safeParse({ ...base, postType: "discussion", status: "published" }).success).toBe(false);
  });

  it("enforces length limits", () => {
    expect(guildPostSchema.safeParse({ ...base, postType: "discussion", title: "x".repeat(141) }).success).toBe(false);
    expect(guildPostSchema.safeParse({ ...base, postType: "discussion", body: "x".repeat(3001) }).success).toBe(false);
  });
});

describe("guildQuerySchema", () => {
  it("drops bad values instead of throwing", () => {
    expect(
      guildQuerySchema.parse({ type: "spam", sort: "hot", city: "atlantis", page: "-3", institution: "a b" }),
    ).toEqual({});
    expect(guildQuerySchema.parse({ type: "job", sort: "engaged", city: "pune", page: "2" })).toMatchObject({
      type: "job",
      sort: "engaged",
      city: "pune",
      page: 2,
    });
  });
});

describe("guildReportSchema", () => {
  it("targets exactly one post or comment", () => {
    expect(guildReportSchema.safeParse({ reason: "spam" }).success).toBe(false);
    expect(guildReportSchema.safeParse({ reason: "spam", postId: INST, commentId: INST }).success).toBe(false);
    expect(guildReportSchema.safeParse({ reason: "spam", postId: INST }).success).toBe(true);
  });
});

describe("format", () => {
  it("weights comments double and decays with a ~5 day half-life", () => {
    expect(engagementScore(4, 3, 0)).toBe(10);
    expect(engagementScore(4, 3, 120)).toBeCloseTo(5);
    expect(engagementScore(10, 0, 240)).toBeLessThan(engagementScore(4, 0, 0));
  });
  it("formats relative time", () => {
    const now = new Date("2026-12-27T12:00:00Z");
    const ago = (ms: number) => timeAgo(new Date(now.getTime() - ms), now);
    expect(ago(10_000)).toBe("just now");
    expect(ago(5 * 60_000)).toBe("5m");
    expect(ago(3 * 3600_000)).toBe("3h");
    expect(ago(2 * 86400_000)).toBe("2d");
    expect(ago(14 * 86400_000)).toBe("2w");
    expect(ago(60 * 86400_000)).toBe("2mo");
    expect(ago(400 * 86400_000)).toBe("1y");
  });
  it("builds initials and link hosts", () => {
    expect(initials("Sunita Deshpande")).toBe("SD");
    expect(initials("Ananya R.")).toBe("AR");
    expect(initials("  ")).toBe("?");
    expect(linkHost("https://www.example.org/a/b")).toBe("example.org");
  });
});
