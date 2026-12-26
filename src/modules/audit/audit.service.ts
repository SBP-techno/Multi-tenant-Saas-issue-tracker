import { withTenant } from "../../db/withTenant";
import { decodeCursor, encodeCursor } from "../../lib/cursor";

type Query = {
  limit: number;
  cursor?: string;
  entityType?: string;
  entityId?: string;
  action?: string;
};

const select = {
  id: true, actorId: true, action: true,
  entityType: true, entityId: true, diff: true, createdAt: true,
} as const;

export function listAuditLogs(orgId: string, q: Query) {
  return withTenant(orgId, async (tx) => {
    const c = q.cursor ? decodeCursor(q.cursor) : null;

    const rows = await tx.auditLog.findMany({
      where: {
        orgId,
        ...(q.entityType ? { entityType: q.entityType } : {}),
        ...(q.entityId ? { entityId: q.entityId } : {}),
        ...(q.action ? { action: q.action } : {}),
        ...(c
          ? { OR: [{ createdAt: { lt: c.createdAt } }, { createdAt: c.createdAt, id: { lt: c.id } }] }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: q.limit + 1,
      select,
    });

    const hasMore = rows.length > q.limit;
    const items = hasMore ? rows.slice(0, q.limit) : rows;
    const last = items.at(-1);
    return { items, nextCursor: hasMore && last ? encodeCursor(last.createdAt, last.id) : null };
  });
}