import { Router } from "express";
import { requirePermission } from "../../middleware/requirePermission";
import * as c from "./projects.controllers";

export const projectsRouter = Router({ mergeParams: true });
projectsRouter.get("/", requirePermission("project:read"), c.list);
projectsRouter.post("/", requirePermission("project:manage"), c.create);
projectsRouter.patch("/:projectId", requirePermission("project:manage"), c.rename);
projectsRouter.delete("/:projectId", requirePermission("project:manage"), c.remove);