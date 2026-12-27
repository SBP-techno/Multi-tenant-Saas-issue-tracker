import pg from "pg";
import request from "supertest";
import { app } from "../src/app";

export type Role = "OWNER" | "MEMBER" | "VIEWER";
export type Actor = { id: string; email: string; token: string };

export const api = () => request(app);
export const auth = (a: Actor) => ({ Authorization: `Bearer ${a.token}` });

// owner-level connection, used only to prepare and inspect test data
let pool: pg.Pool | null = null;
const db = () => (pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 }));

export async function closeDb() {
  await pool?.end();
  pool = null;
}

export async function sql<T extends pg.QueryResultRow = any>(text: string, params: unknown[] = []) {
  return (await db().query<T>(text, params)).rows;
}

export async function resetDb() {
  await sql(`TRUNCATE "AuditLog","Comment","Issue","Project","Invite","Membership","RefreshToken","Organization","User" CASCADE`);
}

export const addMember = (orgId: string, userId: string, role: Role) =>
  sql(`INSERT INTO "Membership" ("orgId","userId",role) VALUES ($1,$2,$3)`, [orgId, userId, role]);

let n = 0;
export async function signup(label = "user"): Promise<Actor> {
  const email = `${label}-${Date.now()}-${n++}@test.com`;
  const body = { email, password: "password123" };
  const reg = await api().post("/auth/register").send(body);
  const login = await api().post("/auth/login").send(body);
  return { id: reg.body.id, email, token: login.body.accessToken };
}

export async function createOrg(owner: Actor, name = "Acme") {
  const res = await api().post("/orgs").set(auth(owner)).send({ name });
  return res.body.id as string;
}

export async function createProject(actor: Actor, orgId: string, name = "Website") {
  const res = await api().post(`/orgs/${orgId}/projects`).set(auth(actor)).send({ name });
  return res.body.id as string;
}

export async function createIssue(actor: Actor, orgId: string, projectId: string, title = "Bug") {
  const res = await api().post(`/orgs/${orgId}/issues`).set(auth(actor)).send({ projectId, title });
  return res.body as { id: string; version: number };
}