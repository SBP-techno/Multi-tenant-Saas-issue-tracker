import { z } from "zod";

export const STATUSES = ["OPEN", "IN_PROGRESS", "DONE"] as const;

export const createIssueInput = z.object({
  projectId: z.uuid(),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(10000).default(""),
  assigneeId: z.uuid().nullable().optional(),
});

const fields = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: z.string().max(10000),
    status: z.enum(STATUSES),
    assigneeId: z.uuid().nullable(),
  })
  .partial();

export const updateIssueInput = fields
  .extend({ version: z.int().positive() })
  .refine((o) => Object.keys(o).some((k) => k !== "version"), "Nothing to update");

export const listIssuesQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().max(200).optional(),
  status: z.enum(STATUSES).optional(),
  projectId: z.uuid().optional(),
  assigneeId: z.uuid().optional(),
  q: z.string().trim().min(1).max(100).optional(),
});
export type ListIssuesQuery = z.infer<typeof listIssuesQuery>;

export type CreateIssueInput = z.infer<typeof createIssueInput>;
export type UpdateIssueInput = z.infer<typeof updateIssueInput>;