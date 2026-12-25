import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { requireMembership } from "../../middleware/requireMembership";
import * as c from "./orgs.controller";

export const orgsRouter = Router();
orgsRouter.use(authenticate);
orgsRouter.post("/", c.create);
orgsRouter.get("/", c.listMine);
orgsRouter.get("/:orgId", requireMembership, c.get);