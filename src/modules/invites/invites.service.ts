import { createHash, randomBytes } from "node:crypto";
import { Prisma, type Role } from "../../../generated/prisma/client";
import { prisma } from "../../db/prisma";
import { withTenant } from "../../db/withTenant";
import { AppError } from "../../lib/errors";
import { recordAudit } from "../../lib/audit";

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
const INVITE_TTL = 7 * 24 * 60 * 60 * 1000;

export function createInvite(orgId: string, actorId: string, email: string, role: Role) {
  const token = randomBytes(32).toString("hex");

  return withTenant(orgId, async (tx) => {
    const user = await tx.user.findUnique({ where: { email } });
    if (user) {
      const m = await tx.membership.findUnique({ where: { orgId_userId: { orgId, userId: user.id } } });
      if (m) throw new AppError(409, "Already a member");
    }

    const invite = await tx.invite.create({
      data: { orgId, email, role, tokenHash: sha256(token), invitedById: actorId, expiresAt: new Date(Date.now() + INVITE_TTL) },
      select: { id: true, email: true, role: true, expiresAt: true },
    });
    await recordAudit(tx, {
      orgId, actorId, action: "invite.created",
      entityType: "Invite", entityId: invite.id, diff: { email, role },
    });
    return { ...invite, token }; // shown once; only the hash is stored
  });
}

export async function acceptInvite(userId: string, token: string) {
  const invalid = () => new AppError(404, "Invalid or expired invite");

  const invite = await prisma.invite.findUnique({ where: { tokenHash: sha256(token) } });
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!invite || invite.acceptedAt || invite.expiresAt <= new Date() || invite.email !== user.email) {
    throw invalid();
  }

  return withTenant(invite.orgId, async (tx) => {
    // atomic: only one request can consume the invite
    const { count } = await tx.invite.updateMany({
      where: { id: invite.id, acceptedAt: null, expiresAt: { gt: new Date() } },
      data: { acceptedAt: new Date() },
    });
    if (count !== 1) throw invalid();

    try {
      await tx.membership.create({ data: { orgId: invite.orgId, userId, role: invite.role } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        throw new AppError(409, "Already a member");
      }
      throw e;
    }

    await recordAudit(tx, {
      orgId: invite.orgId, actorId: userId, action: "invite.accepted",
      entityType: "Invite", entityId: invite.id, diff: { role: invite.role },
    });
    return { orgId: invite.orgId, role: invite.role };
  });
}