import { prisma } from "../../db/prisma";

export function createOrg(userId: string, name: string) {
  return prisma.organization.create({
    data: { name, memberships: { create: { userId, role: "OWNER" } } },
    select: { id: true, name: true },
  });
}

export async function listMyOrgs(userId: string) {
  const rows = await prisma.membership.findMany({
    where: { userId },
    select: { role: true, org: { select: { id: true, name: true } } },
  });
  return rows.map((r) => ({ ...r.org, role: r.role }));
}

export async function getOrg(orgId: string) {
  return prisma.organization.findUniqueOrThrow({
    where: { id: orgId },
    select: { id: true, name: true },
  });
}