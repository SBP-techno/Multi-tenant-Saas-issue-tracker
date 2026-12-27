import { beforeAll, describe, expect, it } from "vitest";
import {
  type Actor, addMember, api, auth, createIssue, createOrg, createProject, resetDb, signup, sql,
} from "./helpers";

let owner: Actor, member: Actor, viewer: Actor;
let orgId: string, projectId: string, issueId: string;
const o = () => `/orgs/${orgId}`;

beforeAll(async () => {
  await resetDb();
  owner = await signup("owner");
  member = await signup("member");
  viewer = await signup("viewer");
  orgId = await createOrg(owner);
  await addMember(orgId, member.id, "MEMBER");
  await addMember(orgId, viewer.id, "VIEWER");
  projectId = await createProject(owner, orgId);
  issueId = (await createIssue(owner, orgId, projectId)).id;
});

describe("roles", () => {
  it("lets a Viewer read but not write", async () => {
    expect((await api().get(`${o()}/projects`).set(auth(viewer))).status).toBe(200);
    expect((await api().get(`${o()}/issues`).set(auth(viewer))).status).toBe(200);
    expect((await api().post(`${o()}/projects`).set(auth(viewer)).send({ name: "x" })).status).toBe(403);
    expect((await api().post(`${o()}/issues`).set(auth(viewer)).send({ projectId, title: "x" })).status).toBe(403);
    expect((await api().post(`${o()}/issues/${issueId}/comments`).set(auth(viewer)).send({ body: "x" })).status).toBe(403);
  });

  it("lets a Member work on issues but not manage the org", async () => {
    expect((await api().post(`${o()}/issues`).set(auth(member)).send({ projectId, title: "x" })).status).toBe(201);
    expect((await api().post(`${o()}/issues/${issueId}/comments`).set(auth(member)).send({ body: "hi" })).status).toBe(201);
    expect((await api().post(`${o()}/projects`).set(auth(member)).send({ name: "x" })).status).toBe(403);
    expect((await api().get(`${o()}/audit-logs`).set(auth(member))).status).toBe(403);
    expect((await api().post(`${o()}/invites`).set(auth(member)).send({ email: "a@test.com", role: "VIEWER" })).status).toBe(403);
  });

  it("lets only an Owner read audit logs", async () => {
    expect((await api().get(`${o()}/audit-logs`).set(auth(owner))).status).toBe(200);
  });
});

describe("membership changes", () => {
  it("applies a role change immediately, even with a valid token", async () => {
    const temp = await signup("temp");
    await addMember(orgId, temp.id, "MEMBER");
    const create = () => api().post(`${o()}/issues`).set(auth(temp)).send({ projectId, title: "x" });

    expect((await create()).status).toBe(201);
    await api().patch(`${o()}/members/${temp.id}`).set(auth(owner)).send({ role: "VIEWER" });
    expect((await create()).status).toBe(403);
  });

  it("cuts off a removed member immediately", async () => {
    const gone = await signup("gone");
    await addMember(orgId, gone.id, "MEMBER");
    expect((await api().delete(`${o()}/members/${gone.id}`).set(auth(owner))).status).toBe(204);
    expect((await api().get(o()).set(auth(gone))).status).toBe(404);
  });

  it("protects the last Owner", async () => {
    const solo = await signup("solo");
    const soloOrg = await createOrg(solo, "Solo");
    const url = `/orgs/${soloOrg}/members/${solo.id}`;
    expect((await api().patch(url).set(auth(solo)).send({ role: "MEMBER" })).status).toBe(409);
    expect((await api().delete(url).set(auth(solo))).status).toBe(409);
  });
});

describe("invites", () => {
  it("works once, for the invited email only", async () => {
    const invitee = await signup("invitee");
    const stranger = await signup("stranger");
    const invite = await api().post(`${o()}/invites`).set(auth(owner)).send({ email: invitee.email, role: "MEMBER" });
    expect(invite.status).toBe(201);
    const token = invite.body.token;

    expect((await api().post("/invites/accept").set(auth(stranger)).send({ token })).status).toBe(404);
    expect((await api().post("/invites/accept").set(auth(invitee)).send({ token })).status).toBe(200);
    expect((await api().post("/invites/accept").set(auth(invitee)).send({ token })).status).toBe(404);
  });

  it("rejects an expired invite", async () => {
    const late = await signup("late");
    const invite = await api().post(`${o()}/invites`).set(auth(owner)).send({ email: late.email, role: "VIEWER" });
    await sql(`UPDATE "Invite" SET "expiresAt" = now() - interval '1 day' WHERE id = $1`, [invite.body.id]);
    expect((await api().post("/invites/accept").set(auth(late)).send({ token: invite.body.token })).status).toBe(404);
  });
});