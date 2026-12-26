import { Router } from "express";
import { requirePermission } from "../../middleware/requirePermission";
import { commentsRouter } from "../comments/comments.routes";
import * as c from "./issues.controllers";

export const issuesRouter = Router({ mergeParams: true });
issuesRouter.get("/", requirePermission("issue:read"), c.list);
issuesRouter.post("/", requirePermission("issue:write"), c.create);
issuesRouter.get("/:issueId", requirePermission("issue:read"), c.get);
issuesRouter.patch("/:issueId", requirePermission("issue:write"), c.update);
issuesRouter.use("/:issueId/comments", commentsRouter);