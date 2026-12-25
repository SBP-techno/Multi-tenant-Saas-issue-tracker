import type { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma";
import { AppError } from "../lib/errors";

export const requireMembership: RequestHandler = async (req, _res, next) => {
  const orgId = z.uuid().safeParse(req.params.orgId);
  if (!orgId.success) throw new AppError(404, "Not found");

  const membership = await prisma.membership.findUnique({
    where: { orgId_userId: { orgId: orgId.data, userId: req.userId! } },
    select: { orgId: true, role: true },
  });
  if (!membership) throw new AppError(404, "Not found");

  req.membership = membership;
  next();
};