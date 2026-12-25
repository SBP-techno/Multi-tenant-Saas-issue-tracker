import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "./prisma";

export function withTenant<T>(orgId: string, fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.org_id', ${orgId}, true)`;
        return fn(tx);
    });
}