import { withTenant } from "../../db/withTenant";
import { AppError } from "../../lib/errors";
import { recordAudit } from "../../lib/audit";
import { decodeCursor, encodeCursor } from "../../lib/cursor";

const select = { id: true, issueId: true, authorId: true, body: true, createdAt: true } as const;

type ListCommentsQuery = { limit: number; cursor?: string };

export function createComment(orgId: string, actorId: string, issueId: string, body: string) {
  return withTenant(orgId, async (tx) => {
    const issue = await tx.issue.findFirst({ where: { id: issueId, orgId } });
    if (!issue) throw new AppError(404, "Not found");

    const comment = await tx.comment.create({
      data: { orgId, issueId, authorId: actorId, body },
      select,
    });
    await recordAudit(tx, {
      orgId, actorId, action: "comment.created",
      entityType: "Comment", entityId: comment.id, diff: { issueId },
    });
    return comment;
  });
}

export function listComments(orgId: string, issueId: string, q: ListCommentsQuery) {
  return withTenant(orgId, async (tx) => {
    const issue = await tx.issue.findFirst({ where: { id: issueId, orgId } });
    if (!issue) throw new AppError(404, "Not found");

    const c = q.cursor ? decodeCursor(q.cursor) : null;
    const rows = await tx.comment.findMany({
      where: {
        orgId,
        issueId,
        ...(c
          ? { OR: [{ createdAt: { gt: c.createdAt } }, { createdAt: c.createdAt, id: { gt: c.id } }] }
          : {}),
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: q.limit + 1,
      select,
    });

    const hasMore = rows.length > q.limit;
    const items = hasMore ? rows.slice(0, q.limit) : rows;
    const last = items.at(-1);
    return { items, nextCursor: hasMore && last ? encodeCursor(last.createdAt, last.id) : null };
  });
}