import type { Request, Response } from "express";
import { z } from "zod";
import * as invites from "./invites.service";

const createBody = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  role: z.enum(["OWNER", "MEMBER", "VIEWER"]),
});
const acceptBody = z.object({ token: z.string().length(64) });

export async function create(req: Request, res: Response) {
  const { email, role } = createBody.parse(req.body);
  res.status(201).json(await invites.createInvite(req.membership!.orgId, req.userId!, email, role));
}

export async function accept(req: Request, res: Response) {
  const { token } = acceptBody.parse(req.body);
  res.json(await invites.acceptInvite(req.userId!, token));
}