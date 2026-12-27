/**
 * Seed script: `npm run db:seed`
 *
 * ALL institutions below are FICTIONAL (real localities, invented names) and
 * flagged `is_demo = true`. Never seed invented reviews against a real,
 * identifiable school: that is a defamation risk and misleading to parents.
 */
import { sql } from "drizzle-orm";
import { connect } from "./connect";
import * as s from "./schema";
import { seedGuild } from "./seed-guild";
import { PARAMETERS, DETAIL_PARAMETER_KEYS, type FeeBand, type Stage } from "@/lib/constants";

// Deterministic PRNG so every developer gets the same dataset.
let seed = 20261227;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
const between = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
const slugify = (str: string) =>
  str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

type Seed = {
  name: string;
  type: "nursery" | "school";
  city: string;
  locality: string;
  pincode: string;
  boards: string[];
  grades: string;
  age: [number, number];
  fee: FeeBand;
  lat: number;
  lng: number;
  verification: "unverified" | "verified" | "claimed";
  est: number;
  /** Underlying "true quality" per parameter — reviews are sampled around it. */
  quality: number;
  blurb: string;
};

const INSTITUTIONS: Seed[] = [
  // Bengaluru
  { name: "Little Banyan Montessori House", type: "nursery", city: "bengaluru", locality: "Indiranagar", pincode: "560038", boards: ["Montessori"], grades: "Playgroup – UKG", age: [1.5, 6], fee: "1l_2l", lat: 12.9719, lng: 77.6412, verification: "claimed", est: 2011, quality: 4.4, blurb: "AMI-trained guides, mixed-age classrooms and a large shaded garden." },
  { name: "Koramangala Kidsville Preschool", type: "nursery", city: "bengaluru", locality: "Koramangala 5th Block", pincode: "560095", boards: ["Reggio Emilia"], grades: "Playgroup – UKG", age: [1.5, 6], fee: "2l_4l", lat: 12.9352, lng: 77.6245, verification: "verified", est: 2016, quality: 3.9, blurb: "Project-based Reggio-inspired preschool with an atelier and daycare till 6 pm." },
  { name: "Sahyadri Valley Public School", type: "school", city: "bengaluru", locality: "Whitefield", pincode: "560066", boards: ["CBSE"], grades: "Nursery – Grade 12", age: [3, 18], fee: "1l_2l", lat: 12.9698, lng: 77.7499, verification: "verified", est: 2004, quality: 3.7, blurb: "Large CBSE campus with strong sports facilities and an extensive bus network." },
  { name: "Cubbon Heights International School", type: "school", city: "bengaluru", locality: "Hebbal", pincode: "560024", boards: ["IB", "IGCSE"], grades: "KG – Grade 12", age: [4, 18], fee: "above_4l", lat: 13.0358, lng: 77.597, verification: "claimed", est: 2009, quality: 4.2, blurb: "IB PYP/MYP/DP continuum school with a dedicated learning-support centre." },
  { name: "Nandi Hills Waldorf School", type: "school", city: "bengaluru", locality: "Yelahanka", pincode: "560064", boards: ["Waldorf"], grades: "KG – Grade 8", age: [4, 14], fee: "1l_2l", lat: 13.1007, lng: 77.5963, verification: "unverified", est: 2013, quality: 4.0, blurb: "Small Waldorf school focused on arts, crafts and nature-based learning." },
  { name: "Jayanagar Vidya Mandir", type: "school", city: "bengaluru", locality: "Jayanagar 4th Block", pincode: "560011", boards: ["State Board"], grades: "LKG – Grade 10", age: [3.5, 16], fee: "under_50k", lat: 12.925, lng: 77.5838, verification: "unverified", est: 1978, quality: 3.4, blurb: "Long-standing Karnataka State Board school with Kannada and English medium sections." },
  // Mumbai
  { name: "Bandra Bay Montessori", type: "nursery", city: "mumbai", locality: "Bandra West", pincode: "400050", boards: ["Montessori"], grades: "Playgroup – UKG", age: [1.5, 6], fee: "2l_4l", lat: 19.0596, lng: 72.8295, verification: "verified", est: 2012, quality: 4.3, blurb: "Montessori preschool with a parent-toddler programme and small batches." },
  { name: "Powai Lakeside Playschool", type: "nursery", city: "mumbai", locality: "Powai", pincode: "400076", boards: ["Reggio Emilia"], grades: "Playgroup – UKG", age: [1.5, 6], fee: "1l_2l", lat: 19.1176, lng: 72.906, verification: "unverified", est: 2018, quality: 3.5, blurb: "Play-based preschool near Hiranandani with an in-house daycare." },
  { name: "Arabian Sea International Academy", type: "school", city: "mumbai", locality: "Andheri West", pincode: "400058", boards: ["IGCSE", "IB"], grades: "Nursery – Grade 12", age: [3, 18], fee: "above_4l", lat: 19.1364, lng: 72.8296, verification: "claimed", est: 2006, quality: 3.8, blurb: "Cambridge and IB school with strong debating and robotics programmes." },
  { name: "Dadar Saraswati High School", type: "school", city: "mumbai", locality: "Dadar", pincode: "400028", boards: ["ICSE/ISC"], grades: "Jr KG – Grade 12", age: [3.5, 18], fee: "50k_1l", lat: 19.0178, lng: 72.8478, verification: "verified", est: 1965, quality: 4.0, blurb: "Heritage ICSE school known for academics and a large alumni network." },
  { name: "Thane Greenfields CBSE School", type: "school", city: "mumbai", locality: "Thane West", pincode: "400601", boards: ["CBSE"], grades: "Nursery – Grade 12", age: [3, 18], fee: "1l_2l", lat: 19.2183, lng: 72.9781, verification: "unverified", est: 2010, quality: 3.3, blurb: "Growing CBSE school with a new science block and inter-school sports." },
  { name: "Goregaon Sunrise Vidyalaya", type: "school", city: "mumbai", locality: "Goregaon East", pincode: "400063", boards: ["State Board"], grades: "Jr KG – Grade 10", age: [3.5, 16], fee: "under_50k", lat: 19.1663, lng: 72.8526, verification: "unverified", est: 1992, quality: 3.6, blurb: "Affordable Maharashtra State Board school with semi-English medium." },
  // Delhi NCR
  { name: "Gurgaon Tiny Tots Den", type: "nursery", city: "delhi-ncr", locality: "DLF Phase 4, Gurugram", pincode: "122009", boards: ["Montessori"], grades: "Playgroup – UKG", age: [1.5, 6], fee: "1l_2l", lat: 28.4671, lng: 77.0817, verification: "verified", est: 2014, quality: 4.1, blurb: "Montessori preschool with daycare, popular with working parents." },
  { name: "Noida Sprouts Early Years", type: "nursery", city: "delhi-ncr", locality: "Sector 50, Noida", pincode: "201301", boards: ["Reggio Emilia"], grades: "Playgroup – UKG", age: [1.5, 6], fee: "50k_1l", lat: 28.5707, lng: 77.3615, verification: "unverified", est: 2017, quality: 3.6, blurb: "Emergent-curriculum preschool with outdoor sand and water play." },
  { name: "Yamuna Vista Public School", type: "school", city: "delhi-ncr", locality: "Mayur Vihar Phase 1", pincode: "110091", boards: ["CBSE"], grades: "Nursery – Grade 12", age: [3, 18], fee: "50k_1l", lat: 28.6039, lng: 77.2926, verification: "verified", est: 1988, quality: 3.8, blurb: "Established CBSE school with EWS quota admissions and strong board results." },
  { name: "Aravalli Ridge World School", type: "school", city: "delhi-ncr", locality: "Sohna Road, Gurugram", pincode: "122018", boards: ["IB", "CBSE"], grades: "Pre-Nursery – Grade 12", age: [2.5, 18], fee: "above_4l", lat: 28.4089, lng: 77.0422, verification: "claimed", est: 2008, quality: 4.0, blurb: "Dual CBSE/IB campus with riding, swimming and a counselling cell." },
  { name: "Dwarka Shiksha Niketan", type: "school", city: "delhi-ncr", locality: "Sector 12, Dwarka", pincode: "110078", boards: ["CBSE"], grades: "Nursery – Grade 12", age: [3, 18], fee: "50k_1l", lat: 28.5921, lng: 77.046, verification: "unverified", est: 1999, quality: 3.2, blurb: "Mid-size CBSE school; frequent parent feedback on fee hikes." },
  { name: "Lodhi Garden Senior School", type: "school", city: "delhi-ncr", locality: "Lodhi Colony", pincode: "110003", boards: ["ICSE/ISC"], grades: "Grade 1 – Grade 12", age: [6, 18], fee: "2l_4l", lat: 28.5918, lng: 77.2273, verification: "verified", est: 1972, quality: 4.3, blurb: "Central Delhi ICSE school with a strong humanities and music tradition." },
  // Hyderabad
  { name: "Jubilee Hills Little Explorers", type: "nursery", city: "hyderabad", locality: "Jubilee Hills", pincode: "500033", boards: ["Montessori", "Reggio Emilia"], grades: "Playgroup – UKG", age: [1.5, 6], fee: "1l_2l", lat: 17.4326, lng: 78.4071, verification: "claimed", est: 2015, quality: 4.2, blurb: "Blended Montessori-Reggio preschool with a sensory garden." },
  { name: "Gachibowli Bright Steps", type: "nursery", city: "hyderabad", locality: "Gachibowli", pincode: "500032", boards: ["Montessori"], grades: "Playgroup – UKG", age: [1.5, 6], fee: "50k_1l", lat: 17.4401, lng: 78.3489, verification: "unverified", est: 2019, quality: 3.4, blurb: "Preschool + daycare close to the IT corridor, open 8 am – 7 pm." },
  { name: "Deccan Plateau International School", type: "school", city: "hyderabad", locality: "Kondapur", pincode: "500084", boards: ["IGCSE", "CBSE"], grades: "Nursery – Grade 12", age: [3, 18], fee: "2l_4l", lat: 17.4622, lng: 78.3568, verification: "verified", est: 2007, quality: 3.9, blurb: "Cambridge + CBSE school with a large sports academy and GPS-tracked buses." },
  { name: "Secunderabad Cantonment High School", type: "school", city: "hyderabad", locality: "Secunderabad", pincode: "500003", boards: ["State Board"], grades: "LKG – Grade 10", age: [3.5, 16], fee: "under_50k", lat: 17.4399, lng: 78.4983, verification: "unverified", est: 1969, quality: 3.5, blurb: "Telangana State Board school with a large playground and NCC unit." },
  { name: "Banjara Heights Academy", type: "school", city: "hyderabad", locality: "Banjara Hills", pincode: "500034", boards: ["ICSE/ISC"], grades: "Nursery – Grade 12", age: [3, 18], fee: "1l_2l", lat: 17.4156, lng: 78.4347, verification: "verified", est: 1994, quality: 4.1, blurb: "ICSE school with an active parent council and remedial programmes." },
  // Pune
  { name: "Koregaon Park Acorn Montessori", type: "nursery", city: "pune", locality: "Koregaon Park", pincode: "411001", boards: ["Montessori"], grades: "Playgroup – UKG", age: [1.5, 6], fee: "1l_2l", lat: 18.5362, lng: 73.8939, verification: "verified", est: 2010, quality: 4.5, blurb: "Small Montessori house with low ratios and an organic snack programme." },
  { name: "Baner Hilltop Playhouse", type: "nursery", city: "pune", locality: "Baner", pincode: "411045", boards: ["Waldorf"], grades: "Playgroup – UKG", age: [2, 6], fee: "50k_1l", lat: 18.559, lng: 73.7868, verification: "unverified", est: 2018, quality: 3.8, blurb: "Waldorf-inspired kindergarten with rhythm-based days and nature walks." },
  { name: "Sinhagad Road Vidya Bhavan", type: "school", city: "pune", locality: "Sinhagad Road", pincode: "411041", boards: ["State Board", "CBSE"], grades: "Jr KG – Grade 12", age: [3.5, 18], fee: "under_50k", lat: 18.4766, lng: 73.8222, verification: "unverified", est: 1985, quality: 3.3, blurb: "Affordable school offering both State Board and CBSE streams." },
  { name: "Hinjewadi Horizon International", type: "school", city: "pune", locality: "Hinjewadi", pincode: "411057", boards: ["IB", "IGCSE"], grades: "KG – Grade 12", age: [4, 18], fee: "above_4l", lat: 18.5913, lng: 73.7389, verification: "claimed", est: 2012, quality: 3.7, blurb: "International school near the IT park with inclusive education support." },
  { name: "Aundh Deccan English School", type: "school", city: "pune", locality: "Aundh", pincode: "411007", boards: ["ICSE/ISC"], grades: "Nursery – Grade 10", age: [3, 16], fee: "50k_1l", lat: 18.5603, lng: 73.8077, verification: "verified", est: 1981, quality: 4.0, blurb: "ICSE school with a respected science department and quiet campus." },
];

const TITLES_GOOD = [
  "Warm teachers, our child loves going",
  "Great foundation years",
  "Thoughtful, well-run school",
  "Happy with the decision",
  "Strong academics without pressure",
  "Caring staff and clear communication",
];
const TITLES_MIXED = [
  "Good teaching, admin needs work",
  "Decent but fees keep rising",
  "Mixed experience overall",
  "Fine for primary, unsure about later",
];
const TITLES_BAD = ["Communication was a struggle", "Too many hidden charges", "High staff turnover hurt us"];

const PROS = [
  "Teachers are patient and know every child by name. Lots of outdoor play and art.",
  "Phonics programme is excellent and homework load is reasonable for the age.",
  "Clean washrooms, CCTV in corridors and a strict visitor sign-in process.",
  "The school app gives daily updates and the PTMs are genuinely useful.",
  "Buses are GPS tracked and there is always a lady attendant on board.",
  "Supportive counsellor; our child's speech delay was handled with real care.",
  "Lots of activities — music, dance, sports day, field trip every term.",
  "Library and science lab are well stocked; concepts are taught hands-on.",
];
const CONS = [
  "Fee hike every year is 10–12% and the annual charges are not itemised.",
  "Two class teachers changed in one year which unsettled the kids.",
  "Admission process was opaque and the waitlist moved without explanation.",
  "Transport fee is high and pickup timings are not always kept.",
  "Class sizes have grown to 35+, teachers are stretched thin.",
  "Response to emails can take a week; escalation path is unclear.",
  "Too much emphasis on exams from Grade 3 onwards.",
  "Limited support for special needs beyond a part-time counsellor.",
];
const ADVICE = [
  "Visit during a regular school day, not just the open house.",
  "Ask for the fee history of the last three years before you commit.",
  "Talk to parents at the gate at pickup — they are candid.",
  "Check the bus route timing for your area before admission.",
  "",
];

const SUMMARIES_GOOD = [
  "Our child has been here two years and has become confident and curious. Teachers are approachable and the curriculum is well paced.",
  "We moved from another city and the transition was smooth. The school communicates clearly and the campus feels safe.",
  "Balanced approach to academics and play. We would choose it again for our younger one.",
];
const SUMMARIES_MIXED = [
  "Teaching is good but the administration is slow and the fee structure keeps changing. Worth it if you live nearby.",
  "Academics are solid, though staff turnover and large class sizes were a concern for us this year.",
];
const SUMMARIES_BAD = [
  "We had high expectations but communication with the office was consistently poor, and surprise charges kept appearing.",
  "Our child struggled after two teacher changes mid-year. Management did not respond well to parent feedback.",
];

const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n)));

/**
 * FB-005 demo: some ratings carry a one-line topic comment. Drawn from a
 * separate PRNG so adding them does not change any other seeded value.
 */
let seed2 = 7;
const rand2 = () => {
  seed2 = (seed2 * 1664525 + 1013904223) % 4294967296;
  return seed2 / 4294967296;
};
const TOPIC_COMMENTS: Record<string, { good: string[]; bad: string[] }> = {
  fees: {
    good: ["Fee increase was announced in advance and every charge is itemised.", "Fair for what you get; no surprise charges in two years."],
    bad: ["Annual charges went up twice in one year without notice.", "Extra payments for every event and the uniform add up quickly."],
  },
  transport: {
    good: ["The bus is tracked live in the app and the attendant waits until we arrive.", "Pickup is always on time on our route."],
    bad: ["Bus is often 20 minutes late and the tracking rarely works.", "No attendant on the van on our route."],
  },
  safety: {
    good: ["Visitors cannot get past the gate without an ID check.", "Washrooms are cleaned every hour and there is a nurse on campus."],
    bad: ["Washrooms are not cleaned often enough.", "Gate security lets parents in without checking."],
  },
  staff: {
    good: ["Same class teacher and assistant for the whole year.", "Small groups with two adults in every class."],
    bad: ["Our class teacher changed twice in one term.", "Classes have become too large for one teacher."],
  },
  responsiveness: {
    good: ["The coordinator replies to messages the same day.", "PTMs are detailed and the teacher shares examples of work."],
    bad: ["Emails go unanswered for a week.", "PTMs are five minutes and feel like a formality."],
  },
  admissions: {
    good: ["Admission criteria were published and the waitlist was transparent.", "No donation was asked for at any point."],
    bad: ["We were asked for a 'building fund' contribution at admission.", "Waitlist order changed without any explanation."],
  },
  inclusion: {
    good: ["They arranged a shadow teacher and adapted the classroom for our son.", "The counsellor meets us every month."],
    bad: ["Support for special needs is limited to a part-time counsellor.", "They suggested we look elsewhere after the assessment."],
  },
  academics: {
    good: ["Phonics teaching is excellent and the reading progress is clear.", "Concepts are taught hands-on, not by rote."],
    bad: ["Too much rote learning and worksheets.", "Homework is heavy for the age group."],
  },
};
function topicComment(key: string, score: number): string | null {
  const pool = TOPIC_COMMENTS[key];
  if (!pool || rand2() > 0.35) return null;
  const list = score >= 4 ? pool.good : score <= 2 ? pool.bad : rand2() > 0.5 ? pool.good : pool.bad;
  return list[Math.floor(rand2() * list.length)];
}

async function main() {
  const { db, close } = await connect({ migrate: true });
  console.log("→ Resetting tables");
  await db.execute(sql`TRUNCATE guild_reports, guild_bookmarks, guild_reactions, guild_comments, guild_posts,
    guild_club_members, guild_clubs, guild_profiles, audit_log, rate_limit_events, data_requests, saved_institutions,
    institution_replies, reports, review_ratings, reviews, review_parameters, institutions,
    consents, sessions, otp_challenges, users RESTART IDENTITY CASCADE`);

  await db.insert(s.reviewParameters).values(
    PARAMETERS.map((p, i) => ({
      key: p.key,
      label: p.label,
      description: p.description,
      appliesTo: [...p.appliesTo],
      sortOrder: i,
    })),
  );

  // Staff accounts. Demo phone numbers — log in with these in dev (OTP shown on screen).
  const [admin] = await db
    .insert(s.users)
    .values({ phoneE164: "+919999900000", role: "admin", phoneVerifiedAt: new Date(), city: "bengaluru" })
    .returning();
  await db.insert(s.users).values({ phoneE164: "+919999900001", role: "moderator", phoneVerifiedAt: new Date() });
  const [demoParent] = await db
    .insert(s.users)
    .values({ phoneE164: "+919876500000", role: "parent", phoneVerifiedAt: new Date(), city: "bengaluru" })
    .returning();

  console.log(`→ Inserting ${INSTITUTIONS.length} demo institutions`);
  const inst = await db
    .insert(s.institutions)
    .values(
      INSTITUTIONS.map((i) => ({
        slug: slugify(`${i.name}-${i.city}`),
        name: i.name,
        type: i.type,
        city: i.city,
        locality: i.locality,
        pincode: i.pincode,
        address: `${i.locality}, ${i.pincode}`,
        boards: i.boards,
        gradesLabel: i.grades,
        ageMinYears: i.age[0],
        ageMaxYears: i.age[1],
        feeBand: i.fee,
        lat: i.lat,
        lng: i.lng,
        verificationStatus: i.verification,
        establishedYear: i.est,
        description: i.blurb,
        isDemo: true,
      })),
    )
    .returning();

  // Pool of seed parents (fictional numbers in a reserved-looking range).
  const parents = await db
    .insert(s.users)
    .values(
      Array.from({ length: 160 }, (_, n) => ({
        phoneE164: `+9190000${String(n).padStart(5, "0")}`,
        phoneVerifiedAt: new Date(),
        city: pick(["bengaluru", "mumbai", "delhi-ncr", "hyderabad", "pune"]),
      })),
    )
    .returning();

  let reviewCount = 0;
  const pendingIds: string[] = [];
  const approvedIds: string[] = [];
  for (const [idx, row] of inst.entries()) {
    const meta = INSTITUTIONS[idx];
    const n = idx % 7 === 6 ? 2 : between(4, 13); // a few thin profiles to exercise empty states
    const reviewers = [...parents].sort(() => rand() - 0.5).slice(0, n);
    for (const p of reviewers) {
      const overall = clamp(meta.quality + (rand() - 0.5) * 2.2);
      const tone = overall >= 4 ? "good" : overall === 3 ? "mixed" : "bad";
      const stages: Stage[] =
        meta.type === "nursery" ? ["playgroup", "nursery", "kg"] : ["kg", "primary", "middle", "secondary", "senior_secondary"];
      const status = rand() < 0.88 ? "approved" : rand() < 0.5 ? "pending" : "flagged";
      const createdAt = new Date(Date.now() - between(3, 700) * 86400000);
      const [r] = await db
        .insert(s.reviews)
        .values({
          institutionId: row.id,
          userId: p.id,
          status,
          overallRating: overall,
          wouldRecommend: overall >= 4 || (overall === 3 && rand() > 0.5),
          stage: pick(stages),
          cohortYear: rand() > 0.3 ? between(2021, 2026) : null,
          board: meta.boards[0],
          title: pick(tone === "good" ? TITLES_GOOD : tone === "mixed" ? TITLES_MIXED : TITLES_BAD),
          summary: pick(tone === "good" ? SUMMARIES_GOOD : tone === "mixed" ? SUMMARIES_MIXED : SUMMARIES_BAD),
          pros: pick(PROS),
          cons: rand() > 0.15 ? pick(CONS) : null,
          advice: pick(ADVICE) || null,
          reviewerCity: p.city,
          autoFlags:
            status === "flagged"
              ? { pii: [], profanity: [], risk: ["names-individual"] }
              : { pii: [], profanity: [], risk: [] },
          moderatedBy: status === "approved" ? admin.id : null,
          moderatedAt: status === "approved" ? createdAt : null,
          createdAt,
          updatedAt: createdAt,
        })
        .returning();
      reviewCount++;
      if (status === "approved") approvedIds.push(r.id);
      else pendingIds.push(r.id);

      // Parent opts into a random subset of detail parameters (realistic sparsity).
      const chosen = DETAIL_PARAMETER_KEYS.filter(() => rand() < 0.55);
      const bias: Record<string, number> = {
        fees: meta.fee === "above_4l" || meta.fee === "2l_4l" ? -0.6 : 0.1,
        transport: -0.2,
        inclusion: meta.boards.some((b) => ["IB", "IGCSE", "Montessori"].includes(b)) ? 0.3 : -0.4,
      };
      await db.insert(s.reviewRatings).values([
        { reviewId: r.id, parameterKey: "overall", score: overall },
        ...chosen.map((k) => {
          const score = clamp(meta.quality + (bias[k] ?? 0) + (rand() - 0.5) * 2);
          return { reviewId: r.id, parameterKey: k, score, comment: topicComment(k, score) };
        }),
      ]);
    }
  }

  // One pending review from the demo parent so /me shows a moderation status.
  const [demoReview] = await db
    .insert(s.reviews)
    .values({
      institutionId: inst[0].id,
      userId: demoParent.id,
      status: "pending",
      overallRating: 4,
      wouldRecommend: true,
      stage: "nursery",
      cohortYear: 2025,
      board: "Montessori",
      title: "Gentle start for a shy child",
      summary: "Our daughter was very shy and the guides gave her time to settle. Settling-in week was handled beautifully.",
      pros: "Mixed-age classroom, calm environment, very clean.",
      cons: "Pickup traffic on the main road is chaotic.",
      reviewerCity: "bengaluru",
      autoFlags: { pii: [], profanity: [], risk: [] },
    })
    .returning();
  await db.insert(s.reviewRatings).values([
    { reviewId: demoReview.id, parameterKey: "overall", score: 4 },
    { reviewId: demoReview.id, parameterKey: "safety", score: 5 },
  ]);
  await db.insert(s.savedInstitutions).values([
    { userId: demoParent.id, institutionId: inst[0].id },
    { userId: demoParent.id, institutionId: inst[3].id },
  ]);

  // Reports + a right-of-reply so the admin console has work in it.
  await db.insert(s.reports).values([
    {
      reviewId: approvedIds[2],
      reporterKind: "institution",
      reason: "false_information",
      details: "The fee hike mentioned is incorrect: our published hike for 2025-26 was 8%, circular attached on request.",
      contactEmail: "office@example-school.test",
    },
    {
      reviewId: approvedIds[9],
      reporterKind: "parent",
      reason: "spam",
      details: "This looks copy-pasted from another school's review on the same site.",
    },
  ]);
  const replyReview = await db.query.reviews.findFirst({
    where: (r, { eq, and }) => and(eq(r.id, approvedIds[4])),
  });
  if (replyReview) {
    await db.insert(s.institutionReplies).values({
      reviewId: replyReview.id,
      institutionId: replyReview.institutionId,
      body: "Thank you for the feedback. We have added a second bus on the Whitefield route from June and published the full fee schedule on our website.",
      responderName: "Principal's office",
      contactEmail: "principal@example-school.test",
      status: "approved",
      moderatedAt: new Date(),
    });
  }

  console.log(`✓ Seeded ${inst.length} institutions, ${reviewCount + 1} reviews (${pendingIds.length + 1} awaiting moderation)`);
  const g = await seedGuild(db, inst, demoParent.id);
  console.log(`✓ Shiksha Guild: ${g.profiles} profiles, ${g.posts} posts, ${g.comments} comments, ${g.reactions} reactions`);
  console.log("  Admin login: 99999 00000 · Moderator: 99999 00001 · Demo parent: 98765 00000");
  await close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
