import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../lib/errors";
import type { Role } from "../../generated/prisma/client";

declare module "express-serve-static-core" {
  interface Request {
    userId?: string;
    membership?: { orgId: string; role: Role };
  }
}

export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw new AppError(401, "Missing token");
  try {
    const payload = jwt.verify(header.slice(7), env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof payload === "string" || !payload.sub) throw new Error();
    req.userId = payload.sub;
  } catch (e) {
    console.log("JWT ERROR:", (e as Error).message);
    throw new AppError(401, "Invalid token");
  }
  next();
};