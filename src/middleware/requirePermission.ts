import type { RequestHandler } from "express";
import { AppError } from "../lib/errors";
import { can, type Permission } from "../lib/permissions";

export const requirePermission = (permission: Permission): RequestHandler =>
  (req, _res, next) => {
    if (!req.membership) throw new Error("requirePermission used before requireMembership");
    if (!can(req.membership.role, permission)) throw new AppError(403, "Forbidden");
    next();
  };