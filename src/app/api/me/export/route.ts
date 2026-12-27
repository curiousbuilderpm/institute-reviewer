import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/db/client";
import { consents, dataRequests, reviewRatings, reviews, savedInstitutions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";

/** DPDP right of access: everything we hold about the signed-in user, as JSON. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: { code: "AUTH_REQUIRED", message: "Sign in first" } }, { status: 401 });
  const db = await getDb();
  const myReviews = await db.select().from(reviews).where(eq(reviews.userId, user.id));
  const ratings = myReviews.length
    ? await db.select().from(reviewRatings).where(inArray(reviewRatings.reviewId, myReviews.map((r) => r.id)))
    : [];
  const [saved, consentRows] = await Promise.all([
    db.select().from(savedInstitutions).where(eq(savedInstitutions.userId, user.id)),
    db.select().from(consents).where(eq(consents.userId, user.id)),
  ]);
  await db.insert(dataRequests).values({ userId: user.id, kind: "export", status: "completed", completedAt: new Date() });
  const body = {
    exportedAt: new Date().toISOString(),
    account: { id: user.id, phone: user.phoneE164, email: user.email, city: user.city, role: user.role, createdAt: user.createdAt },
    reviews: myReviews.map((r) => ({ ...r, ratings: ratings.filter((x) => x.reviewId === r.id) })),
    savedInstitutions: saved,
    consents: consentRows,
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "content-type": "application/json",
      "content-disposition": `attachment; filename="shala-my-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "cache-control": "no-store",
    },
  });
}
