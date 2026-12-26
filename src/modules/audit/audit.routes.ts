import { Router } from "express";
import { requirePermission } from "../../middleware/requirePermission";
import * as c from "./audit.controller";

export const auditRouter = Router({ mergeParams: true });
auditRouter.get("/", requirePermission("audit:read"), c.list);