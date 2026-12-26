import type { Request, Response } from "express";
import { z } from "zod";
import * as audit from "./audit.service";

const query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().max(200).optional(),
  entityType: z.enum(["Project", "Issue", "Comment", "Membership", "Invite"]).optional(),
  entityId: z.uuid().optional(),
  action: z.string().max(50).optional(),
});

export async function list(req: Request, res: Response) {
  res.json(await audit.listAuditLogs(req.membership!.orgId, query.parse(req.query)));
}