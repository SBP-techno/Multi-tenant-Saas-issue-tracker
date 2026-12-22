import { createHash, randomBytes } from "node:crypto";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { Prisma } from "../../../generated/prisma/client";
import { env } from "../../config/env";
import { prisma } from "../../db/prisma";
import { AppError } from "../../lib/errors";
import type { Credentials } from "./auth.schema";

export const REFRESH_TTL = 7 * 24 * 60 * 60 * 1000;
const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

async function issueTokens(userId: string) {
    const refreshToken = randomBytes(32).toString("hex");
    await prisma.refreshToken.create({
        data: { userId, tokenHash: sha256(refreshToken), expiresAt: new Date(Date.now() + REFRESH_TTL) },
    });
    const accessToken = jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: "15m" });
    return { accessToken, refreshToken };
}

export async function register({ email, password }: Credentials) {
    try {
        return await prisma.user.create({
            data: { email, passwordHash: await argon2.hash(password) },
            select: { id: true, email: true },
        });
    } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
            throw new AppError(409, "Email already registered");
        }
        throw e;
    }
}

export async function login({ email, password }: Credentials) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await argon2.verify(user.passwordHash, password))) {
        throw new AppError(401, "Invalid email or password");
    }
    return issueTokens(user.id);
}

export async function refresh(token: string) {
    const tokenHash = sha256(token);
    const { count } = await prisma.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { revokedAt: new Date() },
    });
    if (count !== 1) throw new AppError(401, "Invalid session");

    const old = await prisma.refreshToken.findUniqueOrThrow({ where: { tokenHash } });
    return issueTokens(old.userId);
}

export async function logout(token: string) {
    await prisma.refreshToken.updateMany({
        where: { tokenHash: sha256(token), revokedAt: null },
        data: { revokedAt: new Date() },
    });
}