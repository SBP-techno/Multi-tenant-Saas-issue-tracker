import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { requireMembership } from "../../middleware/requireMembership";
import { issuesRouter } from "../issues/issues.routes";
import { projectsRouter } from "../projects/projects.routes";
import { auditRouter } from "../audit/audit.routes";
import * as c from "./orgs.controller";

export const orgsRouter = Router();
orgsRouter.use(authenticate);
orgsRouter.post("/", c.create);
orgsRouter.get("/", c.listMine);
orgsRouter.get("/:orgId", requireMembership, c.get);
orgsRouter.use("/:orgId/projects", requireMembership, projectsRouter);
orgsRouter.use("/:orgId/issues", requireMembership, issuesRouter);
orgsRouter.use("/:orgId/audit-logs", requireMembership, auditRouter);