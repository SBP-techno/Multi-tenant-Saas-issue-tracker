import type { Role } from "../../generated/prisma/client";

const ALL = [
  "project:read", "project:manage",
  "issue:read", "issue:write", "comment:write",
  "member:manage", "audit:read", "member:read"
] as const;

export type Permission = (typeof ALL)[number];

const matrix: Record<Role, readonly Permission[]> = {
  OWNER: ALL,
  MEMBER: ["project:read", "issue:read", "issue:write", "comment:write"],
  VIEWER: ["project:read", "issue:read"],
};

export const can = (role: Role, permission: Permission) => matrix[role].includes(permission);