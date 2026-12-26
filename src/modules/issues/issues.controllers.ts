import type { Request, Response } from "express";
import { z } from "zod";
import { createIssueInput, updateIssueInput } from "./issues.schema";
import * as issues from "./issues.service";
import { listIssuesQuery } from "./issues.schema";

const idParam = z.uuid();

export async function create(req: Request, res: Response) {
  const input = createIssueInput.parse(req.body);
  res.status(201).json(await issues.createIssue(req.membership!.orgId, req.userId!, input));
}

export async function list(req: Request, res: Response) {
  res.json(await issues.listIssues(req.membership!.orgId, listIssuesQuery.parse(req.query)));
}

export async function get(req: Request, res: Response) {
  const id = idParam.parse(req.params.issueId);
  res.json(await issues.getIssue(req.membership!.orgId, id));
}

export async function update(req: Request, res: Response) {
  const id = idParam.parse(req.params.issueId);
  const input = updateIssueInput.parse(req.body);
  res.json(await issues.updateIssue(req.membership!.orgId, req.userId!, id, input));
}