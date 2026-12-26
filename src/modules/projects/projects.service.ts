import { withTenant } from "../../db/withTenant";
import { AppError } from "../../lib/errors";
import { recordAudit } from "../../lib/audit";
import { Prisma } from "../../../generated/prisma/client";
const select = { id: true, name: true } as const;

export function createProject(orgId: string, actorId: string, name: string) {
  return withTenant(orgId, async (tx) => {
    const project = await tx.project.create({ data: { orgId, name }, select });
    await recordAudit(tx, {
      orgId, actorId, action: "project.created",
      entityType: "Project", entityId: project.id, diff: { name },
    });
    return project;
  });
}

export function listProjects(orgId: string) {
  return withTenant(orgId, (tx) =>
    tx.project.findMany({ where: { orgId }, orderBy: { name: "asc" }, select }),
  );
}

export function renameProject(orgId: string, actorId: string, id: string, name: string) {
  return withTenant(orgId, async (tx) => {
    const existing = await tx.project.findFirst({ where: { id, orgId } });
    if (!existing) throw new AppError(404, "Not found");

    const project = await tx.project.update({ where: { id }, data: { name }, select });
    await recordAudit(tx, {
      orgId, actorId, action: "project.renamed",
      entityType: "Project", entityId: id,
      diff: { name: { from: existing.name, to: name } },
    });
    return project;
  });
}

export function deleteProject(orgId: string, actorId: string, id: string) {
  return withTenant(orgId, async (tx) => {
    const existing = await tx.project.findFirst({ where: { id, orgId } });
    if (!existing) throw new AppError(404, "Not found");

    const issues = await tx.issue.count({ where: { projectId: id, orgId } });
    if (issues > 0) throw new AppError(409, "Project still has issues");

    try {
      await tx.project.delete({ where: { id } });
    } catch (e) {
      // an issue was created between the count and the delete
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2003") {
        throw new AppError(409, "Project still has issues");
      }
      throw e;
    }

    await recordAudit(tx, {
      orgId, actorId, action: "project.deleted",
      entityType: "Project", entityId: id, diff: { name: existing.name },
    });
  });
}