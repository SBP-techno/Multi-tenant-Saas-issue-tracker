import type { Prisma } from "../../generated/prisma/client";

export function recordAudit(
    tx: Prisma.TransactionClient,
    e: {
        orgId: string; actorId: string; action: string;
        entityType: string; entityId: string; diff?: Prisma.InputJsonValue;
    },
) {
    return tx.auditLog.create({ data: e });
}