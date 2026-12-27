import type { Prisma, Role } from "../../../generated/prisma/client";
import { prisma } from "../../db/prisma";
import { withTenant } from "../../db/withTenant";
import { AppError } from "../../lib/errors";
import { recordAudit } from "../../lib/audit";

export async function listMembers(orgId: string) {
  const rows = await prisma.membership.findMany({
    where: { orgId },
    select: { role: true, user: { select: { id: true, email: true } } },
    orderBy: { user: { email: "asc" } },
  });
  return rows.map((r) => ({ userId: r.user.id, email: r.user.email, role: r.role }));
}

// serialises owner changes per organisation, so two requests can't both remove the last Owner
async function lockOrg(tx: Prisma.TransactionClient, orgId: string) {
  await tx.$queryRaw`SELECT id FROM "Organization" WHERE id = ${orgId}::uuid FOR UPDATE`;
}

async function assertNotLastOwner(tx: Prisma.TransactionClient, orgId: string) {
  const owners = await tx.membership.count({ where: { orgId, role: "OWNER" } });
  if (owners <= 1) throw new AppError(409, "An organisation must keep at least one Owner");
}

export function changeRole(orgId: string, actorId: string, userId: string, role: Role) {
  return withTenant(orgId, async (tx) => {
    await lockOrg(tx, orgId);
    const target = await tx.membership.findUnique({ where: { orgId_userId: { orgId, userId } } });
    if (!target) throw new AppError(404, "Not found");
    if (target.role === role) return { userId, role };

    if (target.role === "OWNER") await assertNotLastOwner(tx, orgId);

    await tx.membership.update({ where: { orgId_userId: { orgId, userId } }, data: { role } });
    await recordAudit(tx, {
      orgId, actorId, action: "member.role_changed",
      entityType: "Membership", entityId: userId,
      diff: { role: { from: target.role, to: role } },
    });
    return { userId, role };
  });
}

export function removeMember(orgId: string, actorId: string, userId: string) {
  return withTenant(orgId, async (tx) => {
    await lockOrg(tx, orgId);
    const target = await tx.membership.findUnique({ where: { orgId_userId: { orgId, userId } } });
    if (!target) throw new AppError(404, "Not found");

    if (target.role === "OWNER") await assertNotLastOwner(tx, orgId);

    await tx.issue.updateMany({ where: { orgId, assigneeId: userId }, data: { assigneeId: null } });
    await tx.membership.delete({ where: { orgId_userId: { orgId, userId } } });
    await recordAudit(tx, {
      orgId, actorId, action: "member.removed",
      entityType: "Membership", entityId: userId, diff: { role: target.role },
    });
  });
}