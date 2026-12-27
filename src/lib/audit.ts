import "server-only";
import { getDb } from "@/db/client";
import { auditLog } from "@/db/schema";

export async function audit(
  actorUserId: string | null,
  action: string,
  entity: string,
  entityId?: string,
  meta?: Record<string, unknown>,
) {
  const db = await getDb();
  await db.insert(auditLog).values({ actorUserId, action, entity, entityId, meta });
}
