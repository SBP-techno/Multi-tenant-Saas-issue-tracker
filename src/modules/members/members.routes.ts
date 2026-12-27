import { Router } from "express";
import { requirePermission } from "../../middleware/requirePermission";
import * as c from "./members.controller";

export const membersRouter = Router({ mergeParams: true });
membersRouter.get("/", requirePermission("member:read"), c.list);
membersRouter.patch("/:userId", requirePermission("member:manage"), c.changeRole);
membersRouter.delete("/:userId", requirePermission("member:manage"), c.remove);