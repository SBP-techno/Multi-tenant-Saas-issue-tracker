import type { Request, Response } from "express";
import { z } from "zod";
import * as orgs from "./orgs_service";

const createOrgInput = z.object({ name: z.string().trim().min(1).max(100) });

export async function create(req: Request, res: Response) {
  const { name } = createOrgInput.parse(req.body);
  res.status(201).json(await orgs.createOrg(req.userId!, name));
}

export async function listMine(req: Request, res: Response) {
  res.json(await orgs.listMyOrgs(req.userId!));
}

export async function get(req: Request, res: Response) {
  const org = await orgs.getOrg(req.membership!.orgId);
  res.json({ ...org, role: req.membership!.role });
}