import type { Request, Response } from "express";
import { z } from "zod";
import * as projects from "./projects.service";

const body = z.object({ name: z.string().trim().min(1).max(100) });
const idParam = z.uuid();

export async function create(req: Request, res: Response) {
  const { name } = body.parse(req.body);
  res.status(201).json(await projects.createProject(req.membership!.orgId, req.userId!, name));
}

export async function list(req: Request, res: Response) {
  res.json(await projects.listProjects(req.membership!.orgId));
}

export async function rename(req: Request, res: Response) {
  const id = idParam.parse(req.params.projectId);
  const { name } = body.parse(req.body);
  res.json(await projects.renameProject(req.membership!.orgId, req.userId!, id, name));
}

export async function remove(req: Request, res: Response) {
  const id = idParam.parse(req.params.projectId);
  await projects.deleteProject(req.membership!.orgId, req.userId!, id);
  res.status(204).end();
}