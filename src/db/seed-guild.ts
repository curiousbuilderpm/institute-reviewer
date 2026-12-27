/**
 * Shiksha Guild demo data (REQ-001, #6). Called from seed.ts.
 *
 * Every person, post and quote is FICTIONAL. Institutions referenced are the
 * fictional demo institutions from seed.ts (looked up by name), so the
 * cross-links to ratings pages work. Contact details use reserved example
 * domains only. Uses its own PRNG so the rest of the seed stays unchanged.
 */
import type { DB } from "./connect";
import * as s from "./schema";
import { GUILD_CLUBS, type GuildPersona, type GuildPostType, type GuildReaction } from "@/lib/guild/constants";

let seed = 42;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const between = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
const daysAgo = (d: number, h = 0) => new Date(Date.now() - d * 86400_000 - h * 3600_000);
const inDays = (d: number) => new Date(Date.now() + d * 86400_000).toISOString().slice(0, 10);

type P = {
  key: string;
  name: string;
  persona: GuildPersona;
  headline: string;
  city: string;
  inst?: string;
  bridge?: string;
  clubs: string[];
};

const PEOPLE: P[] = [
  {
    key: "meera",
    name: "Meera Iyer",
    persona: "teacher",
    headline: "Primary Maths teacher · 12 yrs · Making numbers friendly",
    city: "bengaluru",
    inst: "Sahyadri Valley Public School",
    clubs: ["book-club", "inter-school-networking"],
  },
  {
    key: "arjun",
    name: "Arjun Kulkarni",
    persona: "teacher",
    headline: "Physics & JEE mentor · ex-IIT Bombay",
    city: "pune",
    clubs: ["hobby-club", "inter-school-networking"],
  },
  {
    key: "farah",
    name: "Farah Siddiqui",
    persona: "teacher",
    headline: "Montessori guide (AMI) · Early years",
    city: "mumbai",
    inst: "Bandra Bay Montessori",
    clubs: ["book-club"],
  },
  {
    key: "ravi",
    name: "Ravi Teja",
    persona: "staff",
    headline: "Transport & admin coordinator",
    city: "hyderabad",
    inst: "Deccan Plateau International School",
    clubs: [],
  },
  {
    key: "ananya",
    name: "Ananya R.",
    persona: "student",
    headline: "Class 10 · Robotics & debate",
    city: "bengaluru",
    inst: "Cubbon Heights International School",
    bridge:
      "Aiming for engineering design. Built a line-following robot (state finalist 2026). Want mentors for portfolio and summer programmes.",
    clubs: ["hobby-club", "gaming-club", "inter-school-networking"],
  },
  {
    key: "kabir",
    name: "Kabir M.",
    persona: "student",
    headline: "Class 9 · Chess 1650 · Speedcuber",
    city: "delhi-ncr",
    inst: "Yamuna Vista Public School",
    bridge:
      "Interested in computer science and game design. Looking for a coding internship-style project next summer.",
    clubs: ["gaming-club", "book-club"],
  },
  {
    key: "zoya",
    name: "Zoya Khan",
    persona: "student",
    headline: "Class 11 Humanities · Reader · MUN",
    city: "mumbai",
    inst: "Arabian Sea International Academy",
    bridge: "Planning for psychology or economics. Wrote for the school magazine; looking for research reading groups.",
    clubs: ["book-club", "inter-school-networking"],
  },
  {
    key: "priya",
    name: "Priya & Nikhil (parents)",
    persona: "parent",
    headline: "Parents of a 4-year-old · moving to Pune",
    city: "pune",
    clubs: ["book-club"],
  },
  {
    key: "sunita",
    name: "Sunita Deshpande",
    persona: "parent",
    headline: "Parent · PTA volunteer",
    city: "mumbai",
    inst: "Dadar Saraswati High School",
    clubs: ["inter-school-networking"],
  },
  {
    key: "vikram",
    name: "Vikram Rao",
    persona: "teacher",
    headline: "Computer Science teacher · Scratch & Python clubs",
    city: "hyderabad",
    inst: "Banjara Heights Academy",
    clubs: ["gaming-club", "hobby-club"],
  },
  {
    key: "acorn",
    name: "Koregaon Park Acorn Montessori",
    persona: "institute",
    headline: "Admissions office",
    city: "pune",
    inst: "Koregaon Park Acorn Montessori",
    clubs: [],
  },
  {
    key: "aravalli",
    name: "Aravalli Ridge World School",
    persona: "institute",
    headline: "Admissions & outreach",
    city: "delhi-ncr",
    inst: "Aravalli Ridge World School",
    clubs: [],
  },
  {
    key: "hinjewadi",
    name: "Hinjewadi Horizon International",
    persona: "institute",
    headline: "Careers & recruitment",
    city: "pune",
    inst: "Hinjewadi Horizon International",
    clubs: [],
  },
  {
    key: "sahyadri",
    name: "Sahyadri Valley Public School",
    persona: "institute",
    headline: "HR · We're hiring",
    city: "bengaluru",
    inst: "Sahyadri Valley Public School",
    clubs: [],
  },
];

type Post = {
  by: string;
  type: GuildPostType;
  title: string;
  body: string;
  inst?: string;
  club?: string;
  city?: string;
  tags?: string[];
  link?: string;
  meta?: Record<string, unknown>;
  age: number; // days
};

const POSTS: Post[] = [
  // Jobs
  {
    by: "sahyadri",
    type: "job",
    title: "Hiring: Primary Maths Teacher (Grades 3–5)",
    body: "We're looking for a patient, hands-on Maths teacher for our primary wing from June. CBSE experience preferred; B.Ed required. You'll co-plan with a team of four and lead our Maths lab hour.",
    inst: "Sahyadri Valley Public School",
    city: "bengaluru",
    tags: ["maths", "primary", "cbse"],
    meta: {
      role: "Primary Maths Teacher",
      employment: "full_time",
      subjects: "Maths",
      experience: "2+ years",
      salary: "₹4.8–6 LPA",
      contact: "careers@example.edu",
    },
    age: 1,
  },
  {
    by: "hinjewadi",
    type: "job",
    title: "IB Diploma Physics Teacher",
    body: "Hinjewadi Horizon is hiring an IBDP Physics teacher. IB training provided for strong candidates from CBSE/ICSE backgrounds. Relocation support available.",
    inst: "Hinjewadi Horizon International",
    city: "pune",
    tags: ["ib", "physics"],
    meta: {
      role: "IBDP Physics Teacher",
      employment: "full_time",
      subjects: "Physics",
      experience: "4+ years",
      salary: "₹9–12 LPA",
      contact: "https://careers.example.edu/ibdp-physics",
    },
    age: 3,
  },
  {
    by: "ravi",
    type: "job",
    title: "Part-time school counsellor (2 days/week)",
    body: "Our secondary section needs a part-time counsellor with an M.A./M.Sc. in Psychology. Experience with adolescents and career guidance is a plus.",
    inst: "Deccan Plateau International School",
    city: "hyderabad",
    tags: ["counsellor", "wellbeing"],
    meta: {
      role: "School Counsellor",
      employment: "part_time",
      subjects: "Psychology",
      experience: "1+ year",
      contact: "hr@example.edu",
    },
    age: 6,
  },
  {
    by: "aravalli",
    type: "job",
    title: "Summer internship: early-years teaching assistant",
    body: "Six-week paid internship for B.Ed or ECCE students in our early-years programme. Learn Reggio-inspired documentation and classroom set-up.",
    inst: "Aravalli Ridge World School",
    city: "delhi-ncr",
    tags: ["internship", "early-years"],
    meta: {
      role: "Teaching Assistant (Intern)",
      employment: "internship",
      subjects: "Early years",
      salary: "₹15k / month stipend",
      contact: "outreach@example.edu",
    },
    age: 9,
  },
  // Tuition
  {
    by: "arjun",
    type: "tuition",
    title: "Physics for Class 11–12 & JEE Main: small batches",
    body: "Concept-first Physics in batches of six. Weekly problem sets, monthly mock tests and doubt sessions on weekends. First class free to see if it suits your child.",
    city: "pune",
    tags: ["physics", "jee", "class-11"],
    meta: {
      offering: "offering",
      subjects: "Physics",
      grades: "11–12",
      mode: "hybrid",
      fee: "₹3,500 / month",
      contact: "arjun.physics@example.com",
    },
    age: 2,
  },
  {
    by: "meera",
    type: "tuition",
    title: "Maths support for Grades 3–6 (weekends)",
    body: "Gentle, activity-based Maths for children who feel anxious about numbers. We use manipulatives and games, not rote drills. Online on Saturdays.",
    city: "bengaluru",
    tags: ["maths", "primary"],
    meta: { offering: "offering", subjects: "Maths", grades: "3–6", mode: "online", fee: "₹1,800 / month" },
    age: 4,
  },
  {
    by: "priya",
    type: "tuition",
    title: "Looking for a phonics tutor near Baner",
    body: "Our daughter (4) is starting at a Waldorf nursery and we'd like light phonics and storytelling at home, twice a week. Anyone you'd recommend?",
    city: "pune",
    tags: ["phonics", "early-years"],
    meta: { offering: "seeking", subjects: "Phonics, reading", grades: "Nursery", mode: "offline" },
    age: 5,
  },
  {
    by: "vikram",
    type: "tuition",
    title: "Python & Scratch coding club for Grades 5–8",
    body: "Project-based coding: games, animations and simple data projects. Group of eight, online, every Wednesday evening. Ends with a showcase for parents.",
    city: "hyderabad",
    tags: ["coding", "python", "scratch"],
    meta: {
      offering: "offering",
      subjects: "Coding, Python, Scratch",
      grades: "5–8",
      mode: "online",
      fee: "₹2,000 / month",
    },
    age: 8,
  },
  // Institute ads (always promoted + linked to ratings)
  {
    by: "acorn",
    type: "institute_ad",
    title: "Open house: see a Montessori morning",
    body: "Visit a real classroom in session, meet our guides and ask about settling-in for 2½–3 year olds. Admissions for the June batch are open.",
    inst: "Koregaon Park Acorn Montessori",
    city: "pune",
    tags: ["admissions", "open-house"],
    meta: { cta: "Book a visit", eventDate: inDays(9), contact: "admissions@example.edu" },
    age: 2,
  },
  {
    by: "aravalli",
    type: "institute_ad",
    title: "Admissions open: Grade 6 and Grade 11 (IB & CBSE)",
    body: "Limited seats in Grade 6 and Grade 11. Scholarship test for Grade 11 applicants. Campus tours every Saturday.",
    inst: "Aravalli Ridge World School",
    city: "delhi-ncr",
    tags: ["admissions", "scholarship"],
    meta: { cta: "Apply now", eventDate: inDays(16), contact: "https://admissions.example.edu" },
    link: "https://admissions.example.edu",
    age: 4,
  },
  {
    by: "hinjewadi",
    type: "institute_ad",
    title: "Free summer robotics camp for Grades 4–8",
    body: "Two weeks of hands-on robotics with our makerspace team. Open to students from any school. Certificates for all participants.",
    inst: "Hinjewadi Horizon International",
    city: "pune",
    tags: ["robotics", "summer-camp"],
    meta: { cta: "Register", eventDate: inDays(30) },
    age: 7,
  },
  // Celebrations
  {
    by: "ananya",
    type: "celebration",
    title: "Our team made the State Robotics finals! 🤖",
    body: "After three months of late evenings, our line-follower qualified for the state finals. Huge thanks to our mentors and to the Hobby Club for testing help.",
    inst: "Cubbon Heights International School",
    city: "bengaluru",
    club: "hobby-club",
    tags: ["robotics", "competition"],
    meta: { kind: "olympiad" },
    age: 1,
  },
  {
    by: "sunita",
    type: "celebration",
    title: "Teacher spotlight: our Class 4 class teacher",
    body: "Our class teacher started a reading corner with books from every family, and now the whole class reads 20 minutes a day. Thank you for the patience and creativity this year.",
    inst: "Dadar Saraswati High School",
    city: "mumbai",
    tags: ["reading", "teacher-spotlight"],
    meta: { kind: "teacher_spotlight" },
    age: 3,
  },
  {
    by: "kabir",
    type: "celebration",
    title: "Gold at the regional Maths Olympiad",
    body: "Never thought I'd enjoy proofs this much. Thanks to everyone in the Gaming Club chess group: puzzles helped more than I expected.",
    inst: "Yamuna Vista Public School",
    city: "delhi-ncr",
    tags: ["olympiad", "maths"],
    meta: { kind: "olympiad" },
    age: 6,
  },
  {
    by: "farah",
    type: "celebration",
    title: "Annual Day: 'Seasons of India' 🎭",
    body: "Our three-year-olds sang about the monsoon and the five-year-olds staged a harvest dance. Every child had a part. Proud of our little performers!",
    inst: "Bandra Bay Montessori",
    city: "mumbai",
    tags: ["annual-day", "cultural"],
    meta: { kind: "cultural" },
    age: 10,
  },
  {
    by: "meera",
    type: "celebration",
    title: "100% pass in Grade 10 boards for our batch",
    body: "Every student in my Maths section cleared their boards, including three who were scared of Maths in Grade 8. This is their win.",
    inst: "Sahyadri Valley Public School",
    city: "bengaluru",
    tags: ["boards", "milestone"],
    meta: { kind: "exam" },
    age: 15,
  },
  // Club updates
  {
    by: "kabir",
    type: "club_update",
    title: "Inter-school online chess blitz: Sunday 5 pm",
    body: "10-minute games, Swiss format, all levels welcome. Reply with your Lichess username and I'll add you to the bracket.",
    club: "gaming-club",
    city: "delhi-ncr",
    tags: ["chess", "tournament"],
    age: 2,
  },
  {
    by: "vikram",
    type: "club_update",
    title: "Game jam: build a 2-player game in 48 hours",
    body: "Theme announced Friday night. Teams of up to three, any engine (Scratch is fine!). Mentors available on Saturday morning.",
    club: "gaming-club",
    city: "hyderabad",
    tags: ["game-jam", "coding"],
    age: 5,
  },
  {
    by: "zoya",
    type: "club_update",
    title: "December pick: 'The Discovery of India' (selected chapters)",
    body: "We're reading chapters 1–3 this month. Discussion on the 28th: what does 'unity in diversity' mean to us today? Reading guide in the comments.",
    club: "book-club",
    city: "mumbai",
    tags: ["nehru", "history"],
    age: 4,
  },
  {
    by: "farah",
    type: "club_update",
    title: "Picture books that build empathy (ages 3–6)",
    body: "Our shelf this month: stories about sharing, new siblings and first days at school. Add your favourites, especially in Hindi, Marathi or Kannada!",
    club: "book-club",
    city: "mumbai",
    tags: ["picture-books", "early-years"],
    age: 7,
  },
  {
    by: "ananya",
    type: "club_update",
    title: "Smart learning showcase: bring your project",
    body: "Science models, apps, art, anything you've built. Five-minute demos on a video call; parents welcome. Sign up in the comments.",
    club: "hobby-club",
    city: "bengaluru",
    tags: ["showcase", "projects"],
    age: 3,
  },
  {
    by: "arjun",
    type: "club_update",
    title: "Paper rockets this weekend",
    body: "Simple build with newspaper and a bicycle pump. Measure range vs launch angle and share your graph. Great for Grades 6–9.",
    club: "hobby-club",
    city: "pune",
    tags: ["science", "experiments"],
    age: 11,
  },
  {
    by: "sunita",
    type: "club_update",
    title: "Mentor hour: ask a college student anything",
    body: "Five volunteers from engineering, design, law and commerce will answer questions from Grade 10–12 students. Parents may join.",
    club: "inter-school-networking",
    city: "mumbai",
    tags: ["mentoring", "careers"],
    age: 2,
  },
  // Discussions
  {
    by: "priya",
    type: "discussion",
    title: "Moving to Pune in June: how did you choose a nursery?",
    body: "We're comparing Montessori and Waldorf nurseries near Baner and Koregaon Park. The ratings here helped. What did you ask on your school visit?",
    inst: "Koregaon Park Acorn Montessori",
    city: "pune",
    tags: ["nursery", "relocation"],
    age: 1,
  },
  {
    by: "meera",
    type: "discussion",
    title: "How much homework is right for Grade 3?",
    body: "I give 15 minutes of practice on weekdays and none on weekends. Parents: does that feel right at home? Teachers: what do you do?",
    city: "bengaluru",
    tags: ["homework", "primary"],
    age: 2,
  },
  {
    by: "zoya",
    type: "discussion",
    title: "Humanities in Class 11: what careers did seniors pick?",
    body: "Lots of people asked me why I didn't take Science. Would love to hear from seniors in psychology, law, design or economics about the path they took.",
    club: "inter-school-networking",
    city: "mumbai",
    tags: ["careers", "humanities"],
    age: 6,
  },
  {
    by: "ravi",
    type: "discussion",
    title: "School bus GPS apps: which one do parents actually use?",
    body: "We're reviewing our transport app. If your child's school uses live tracking, what works and what's annoying?",
    inst: "Deccan Plateau International School",
    city: "hyderabad",
    tags: ["transport", "safety"],
    age: 12,
  },
];

const COMMENTS: [number, string, string][] = [
  [0, "arjun", "Shared with two colleagues who'd be a great fit."],
  [4, "priya", "Is there a demo class this weekend?"],
  [4, "arjun", "Yes, Saturday 10 am. Message details are in the contact field."],
  [6, "farah", "I know a lovely storyteller in Baner; I'll ask if she takes home sessions."],
  [8, "sunita", "Booked a visit for next Saturday. Thanks!"],
  [11, "meera", "Congratulations Ananya and team! 🎉"],
  [11, "vikram", "Brilliant work. Happy to help with the code review before finals."],
  [12, "zoya", "This is so lovely. A reading corner changed our class too."],
  [13, "ananya", "Congrats Kabir!"],
  [16, "ananya", "In! Username in a minute."],
  [16, "vikram", "Count my Class 8 group in, we'll send four players."],
  [18, "kabir", "Joining. Chapter 2 was my favourite."],
  [19, "priya", "'The Big Red Lollipop' and 'Ammachi's Amazing Machines' are big hits at home."],
  [23, "farah", "Ask how they handle settling-in, and whether you can sit in on a class."],
  [23, "sunita", "We also checked the teacher-to-child ratio on the ratings page. It was a good filter."],
  [24, "sunita", "15 minutes sounds right. Reading time matters more to us."],
  [24, "arjun", "Agree. Consistency over quantity."],
  [25, "meera", "A former student is now studying psychology at a liberal arts college; happy to connect you."],
];

export async function seedGuild(db: DB, institutions: { id: string; name: string }[], demoUserId: string) {
  const instId = (name?: string) => (name ? (institutions.find((i) => i.name === name)?.id ?? null) : null);

  await db.insert(s.guildClubs).values(GUILD_CLUBS.map((c, i) => ({ ...c, createdAt: daysAgo(60 - i) })));

  const profiles = await db
    .insert(s.guildProfiles)
    .values(
      PEOPLE.map((p, i) => ({
        guestKeyHash: `seed-${p.key}`, // never a real token hash: nobody can sign in as a seed profile
        displayName: p.name,
        personaTag: p.persona,
        headline: p.headline,
        city: p.city,
        institutionId: instId(p.inst),
        bridgeNotes: p.bridge ?? null,
        createdAt: daysAgo(40 - i),
      })),
    )
    .returning();
  const pid = (key: string) => profiles[PEOPLE.findIndex((p) => p.key === key)].id;

  // The demo parent (98765 00000) gets a Guild profile so signing in shows one.
  await db.insert(s.guildProfiles).values({
    userId: demoUserId,
    displayName: "Demo Parent",
    personaTag: "parent",
    headline: "Parent of a nursery-goer in Bengaluru",
    city: "bengaluru",
  });

  const members = PEOPLE.flatMap((p) =>
    p.clubs.map((c) => ({ clubSlug: c, profileId: pid(p.key), joinedAt: daysAgo(between(5, 35)) })),
  );
  await db.insert(s.guildClubMembers).values(members);

  const posts = await db
    .insert(s.guildPosts)
    .values(
      POSTS.map((p) => {
        const author = PEOPLE.find((x) => x.key === p.by)!;
        return {
          authorId: pid(p.by),
          authorDisplayName: author.name,
          roleTag: author.persona,
          postType: p.type,
          title: p.title,
          body: p.body,
          institutionId: instId(p.inst),
          clubSlug: p.club ?? null,
          city: p.city ?? author.city,
          tags: p.tags ?? [],
          linkUrl: p.link ?? null,
          metadata: p.meta ?? {},
          createdAt: daysAgo(p.age, between(0, 20)),
        };
      }),
    )
    .returning({ id: s.guildPosts.id, createdAt: s.guildPosts.createdAt });

  await db.insert(s.guildComments).values(
    COMMENTS.map(([i, by, body], n) => ({
      postId: posts[i].id,
      authorId: pid(by),
      authorDisplayName: PEOPLE.find((x) => x.key === by)!.name,
      body,
      createdAt: new Date(posts[i].createdAt.getTime() + (n + 1) * 1800_000),
    })),
  );

  // Reactions: celebrations draw Celebrate, discussions Insightful, the rest Like / Support.
  const reactions: { postId: string; profileId: string; type: GuildReaction }[] = [];
  POSTS.forEach((p, i) => {
    const n = between(1, p.type === "celebration" ? PEOPLE.length - 1 : 7);
    const who = [...profiles].sort(() => rand() - 0.5).slice(0, n);
    for (const w of who) {
      const type: GuildReaction =
        p.type === "celebration"
          ? rand() < 0.7
            ? "celebrate"
            : "like"
          : p.type === "discussion"
            ? rand() < 0.5
              ? "insightful"
              : "like"
            : rand() < 0.8
              ? "like"
              : "support";
      reactions.push({ postId: posts[i].id, profileId: w.id, type });
    }
  });
  await db.insert(s.guildReactions).values(reactions);

  return { profiles: profiles.length + 1, posts: posts.length, comments: COMMENTS.length, reactions: reactions.length };
}
