import  { Prisma } from "../../../generated/prisma/client";
import { withTenant } from "../../db/withTenant";
import { AppError } from "../../lib/errors";
import { recordAudit } from "../../lib/audit";
import type { CreateIssueInput, UpdateIssueInput } from "./issues.schema";
import { decodeCursor, encodeCursor } from "../../lib/cursor";
import type { ListIssuesQuery } from "./issues.schema";


const select = {
  id: true, projectId: true, title: true, description: true,
  status: true, assigneeId: true, version: true, createdAt: true,
} as const;

async function assertAssignee(tx: Prisma.TransactionClient, orgId: string, userId: string) {
  const m = await tx.membership.findUnique({ where: { orgId_userId: { orgId, userId } } });
  if (!m) throw new AppError(400, "Assignee is not a member of this organisation");
}

export function createIssue(orgId: string, actorId: string, input: CreateIssueInput) {
  return withTenant(orgId, async (tx) => {
    const project = await tx.project.findFirst({ where: { id: input.projectId, orgId } });
    if (!project) throw new AppError(404, "Project not found");
    if (input.assigneeId) await assertAssignee(tx, orgId, input.assigneeId);

    const issue = await tx.issue.create({
      data: {
        orgId,
        projectId: input.projectId,
        title: input.title,
        description: input.description,
        assigneeId: input.assigneeId ?? null,
      },
      select,
    });
    await recordAudit(tx, {
      orgId, actorId, action: "issue.created",
      entityType: "Issue", entityId: issue.id, diff: { title: issue.title },
    });
    return issue;
  });
}

type IssueRow = {
  id: string; projectId: string; title: string; description: string;
  status: string; assigneeId: string | null; version: number; createdAt: Date;
};

export function listIssues(orgId: string, q: ListIssuesQuery) {
  return withTenant(orgId, async (tx) => {
    const where = [Prisma.sql`"orgId" = ${orgId}::uuid`];
    if (q.status) where.push(Prisma.sql`status = ${q.status}`);
    if (q.projectId) where.push(Prisma.sql`"projectId" = ${q.projectId}::uuid`);
    if (q.assigneeId) where.push(Prisma.sql`"assigneeId" = ${q.assigneeId}::uuid`);
    if (q.q) {
      where.push(Prisma.sql`to_tsvector('english', title || ' ' || description)
        @@ websearch_to_tsquery('english', ${q.q})`);
    }
    if (q.cursor) {
      const c = decodeCursor(q.cursor);
      where.push(Prisma.sql`("createdAt", id) < (${c.createdAt.toISOString()}::timestamp, ${c.id}::uuid)`);
    }

    const rows = await tx.$queryRaw<IssueRow[]>`
      SELECT id, "projectId", title, description, status, "assigneeId", version, "createdAt"
      FROM "Issue"
      WHERE ${Prisma.join(where, " AND ")}
      ORDER BY "createdAt" DESC, id DESC
      LIMIT ${q.limit + 1}`;

    const hasMore = rows.length > q.limit;
    const items = hasMore ? rows.slice(0, q.limit) : rows;
    const last = items.at(-1);
    return { items, nextCursor: hasMore && last ? encodeCursor(last.createdAt, last.id) : null };
  });
}

export function getIssue(orgId: string, id: string) {
  return withTenant(orgId, async (tx) => {
    const issue = await tx.issue.findFirst({ where: { id, orgId }, select });
    if (!issue) throw new AppError(404, "Not found");
    return issue;
  });
}

export function updateIssue(orgId: string, actorId: string, id: string, input: UpdateIssueInput) {
  const { version, ...changes } = input;

  return withTenant(orgId, async (tx) => {
    const existing = await tx.issue.findFirst({ where: { id, orgId } });
    if (!existing) throw new AppError(404, "Not found");
    if (changes.assigneeId) await assertAssignee(tx, orgId, changes.assigneeId);

    const { count } = await tx.issue.updateMany({
      where: { id, orgId, version },
      data: { ...changes, version: { increment: 1 } },
    });
    if (count === 0) throw new AppError(409, "Issue was changed by someone else");

    await recordAudit(tx, {
      orgId, actorId, action: "issue.updated",
      entityType: "Issue", entityId: id, diff: changes,
    });
    return tx.issue.findFirstOrThrow({ where: { id, orgId }, select });
  });
}