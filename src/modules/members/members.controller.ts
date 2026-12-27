import type { Request, Response } from "express";
import { z } from "zod";
import * as members from "./members.service";

const userIdParam = z.uuid();
const roleBody = z.object({ role: z.enum(["OWNER", "MEMBER", "VIEWER"]) });

export async function list(req: Request, res: Response) {
  res.json(await members.listMembers(req.membership!.orgId));
}

export async function changeRole(req: Request, res: Response) {
  const userId = userIdParam.parse(req.params.userId);
  const { role } = roleBody.parse(req.body);
  res.json(await members.changeRole(req.membership!.orgId, req.userId!, userId, role));
}

export async function remove(req: Request, res: Response) {
  const userId = userIdParam.parse(req.params.userId);
  await members.removeMember(req.membership!.orgId, req.userId!, userId);
  res.status(204).end();
}