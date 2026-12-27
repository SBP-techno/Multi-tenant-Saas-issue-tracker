import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { requirePermission } from "../../middleware/requirePermission";
import * as c from "./invites.controller";

// mounted under /orgs/:orgId/invites
export const orgInvitesRouter = Router({ mergeParams: true });
orgInvitesRouter.post("/", requirePermission("member:manage"), c.create);

// mounted at /invites
export const acceptInviteRouter = Router();
acceptInviteRouter.post("/accept", authenticate, c.accept);
