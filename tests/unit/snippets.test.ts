import { describe, expect, it } from "vitest";
import { DETAIL_PARAMETER_KEYS } from "@/lib/constants";
import { countTopic, mentionsTopic, pickSnippets, splitSentences, topicView, type ReviewText } from "@/lib/snippets";

describe("mentionsTopic (FB-004 lexicon)", () => {
  const positives: Record<string, string[]> = {
    fees: ["Fee hike every year is 10–12%.", "Annual charges are not itemised.", "Good value for money.", "They asked ₹20k extra for the annual day."],
    transport: ["Buses are GPS tracked.", "Pickup timings are not always kept.", "The van has no attendant."],
    safety: ["Clean washrooms and CCTV in corridors.", "The campus feels safe.", "Strict visitor sign-in process."],
    staff: ["Two class teachers changed in one year.", "High staff turnover hurt us.", "Class sizes have grown to 35+."],
    responsiveness: ["Response to emails can take a week.", "The PTMs are genuinely useful.", "Management did not respond to feedback."],
    admissions: ["The waitlist moved without explanation.", "No donation was asked for.", "Admission process was opaque."],
    inclusion: ["Supportive counsellor for our child.", "Limited support for special needs.", "They arranged a shadow teacher."],
    academics: ["Phonics programme is excellent.", "Too much emphasis on exams.", "Concepts are taught hands-on."],
  };
  for (const [key, sentences] of Object.entries(positives)) {
    it.each(sentences)(`${key}: matches "%s"`, (s) => expect(mentionsTopic(s, key)).toBe(true));
  }

  it("covers every detail parameter", () => {
    expect(Object.keys(positives).sort()).toEqual([...DETAIL_PARAMETER_KEYS].sort());
  });

  it.each([
    ["fees", "Lots of outdoor play and art."],
    ["fees", "The coffee at the cafe is nice."], // 'fee' inside 'coffee' must not match
    ["transport", "Our child dropped a tooth."], // no prefix matching
    ["responsiveness", "Their approach to play is lovely."], // 'app' must not match 'approach'
    ["inclusion", "We sent the forms on time."], // 'sen' must not match 'sent'
    ["safety", "Music and dance every week."],
  ])("%s: no match for unrelated %s", (key, s) => {
    expect(mentionsTopic(s, key)).toBe(false);
  });
});

describe("splitSentences", () => {
  it("splits on sentence ends and line breaks", () => {
    expect(splitSentences("Great teachers. Fees went up!\nBus is late?")).toEqual(["Great teachers.", "Fees went up!", "Bus is late?"]);
  });
});

const review: ReviewText & { id: string } = {
  id: "r1",
  summary: "Our child is happy here. The fee structure keeps changing.",
  pros: "Teachers are patient. Buses are GPS tracked.",
  cons: "Fee hike every year is 10–12% and the annual charges are not itemised.",
  advice: "Ask for the fee history of the last three years.",
  ratings: [
    { parameterKey: "fees", score: 2, comment: "Uniform and events cost extra every month." },
    { parameterKey: "safety", score: 5, comment: null },
  ],
};

describe("topicView", () => {
  it("returns only the sentences about the topic, parent's topic comment first", () => {
    const v = topicView(review, "fees");
    expect(v.score).toBe(2);
    expect(v.snippets.map((s) => s.source)).toEqual(["comment", "cons", "summary", "advice"]);
    expect(v.snippets[0]).toMatchObject({ tone: "improve", text: "Uniform and events cost extra every month." });
    expect(v.snippets.map((s) => s.text).join(" ")).not.toMatch(/Teachers are patient|happy here/);
  });
  it("tags tone by the field the sentence came from", () => {
    const v = topicView(review, "transport");
    expect(v.snippets).toEqual([{ text: "Buses are GPS tracked.", tone: "liked", source: "pros" }]);
  });
  it("reports a score with no text when the parent only rated the topic", () => {
    expect(topicView(review, "safety")).toEqual({ snippets: [], score: 5 });
  });
});

describe("countTopic / pickSnippets", () => {
  const other: ReviewText & { id: string } = {
    id: "r2",
    summary: "Excellent value for money compared with schools nearby.",
    pros: null,
    cons: null,
    advice: null,
    ratings: [],
  };
  it("counts reviews with something to say about the topic", () => {
    expect(countTopic([review, other], "fees")).toBe(2);
    expect(countTopic([review, other], "inclusion")).toBe(0);
  });
  it("prefers topic comments, then balances liked and could-improve, one per review", () => {
    const s = pickSnippets([review, other], "fees", 2);
    expect(s).toHaveLength(2);
    expect(s[0].source).toBe("comment");
    expect(new Set(s.map((x) => x.reviewId)).size).toBe(2);
  });
});
