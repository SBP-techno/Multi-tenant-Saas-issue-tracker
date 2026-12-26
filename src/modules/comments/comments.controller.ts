import type { Request, Response } from "express";
import { z } from "zod";
import * as comments from "./comments.service";

const idParam = z.uuid();
const body = z.object({ body: z.string().trim().min(1).max(5000) });
const listQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().max(200).optional(),
});
export async function create(req: Request, res: Response) {
  const issueId = idParam.parse(req.params.issueId);
  const { body: text } = body.parse(req.body);
  const create_comment = await comments.createComment(req.membership!.orgId, req.userId!, issueId, text)
  res.status(201).json(create_comment);
}

export async function list(req: Request, res: Response) {
  const issueId = idParam.parse(req.params.issueId);
  res.json(await comments.listComments(req.membership!.orgId, issueId, listQuery.parse(req.query)));
}