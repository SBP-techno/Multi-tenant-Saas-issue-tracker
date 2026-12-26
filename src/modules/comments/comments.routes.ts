import { Router } from "express";
import { requirePermission } from "../../middleware/requirePermission";
import * as c from "./comments.controller";

export const commentsRouter = Router({ mergeParams: true });
commentsRouter.get("/", requirePermission("issue:read"), c.list);
commentsRouter.post("/", requirePermission("comment:write"), c.create);