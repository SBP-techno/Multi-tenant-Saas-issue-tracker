import { beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/db/prisma";
import { withTenant } from "../src/db/withTenant";
import {type Actor, api, auth, createIssue, createOrg, createProject, resetDb, signup} from "./helpers";

let alice: Actor, bob: Actor;
let orgA: string, orgB: string, projectA: string, projectB: string, issueA: string;

beforeAll(async () => {
  await resetDb();
  alice = await signup("alice");
  bob = await signup("bob");
  orgA = await createOrg(alice, "Org A");
  orgB = await createOrg(bob, "Org B");
  projectA = await createProject(alice, orgA);
  projectB = await createProject(bob, orgB);
  issueA = (await createIssue(alice, orgA, projectA, "Secret issue")).id;
});

describe("HTTP isolation: Bob cannot touch Org A", () => {
  const cases = (): [string, string, object?][] => {
    const o = `/orgs/${orgA}`;
    const uid = "00000000-0000-4000-8000-000000000000";
    return [
      ["get", o],
      ["get", `${o}/projects`],
      ["post", `${o}/projects`, { name: "x" }],
      ["patch", `${o}/projects/${projectA}`, { name: "x" }],
      ["delete", `${o}/projects/${projectA}`],
      ["get", `${o}/issues`],
      ["post", `${o}/issues`, { projectId: projectA, title: "x" }],
      ["get", `${o}/issues/${issueA}`],
      ["patch", `${o}/issues/${issueA}`, { title: "x", version: 1 }],
      ["get", `${o}/issues/${issueA}/comments`],
      ["post", `${o}/issues/${issueA}/comments`, { body: "x" }],
      ["get", `${o}/members`],
      ["patch", `${o}/members/${uid}`, { role: "VIEWER" }],
      ["delete", `${o}/members/${uid}`],
      ["post", `${o}/invites`, { email: "x@test.com", role: "MEMBER" }],
      ["get", `${o}/audit-logs`],
    ];
  };

  it("returns 404 for every endpoint", async () => {
    for (const [method, path, body] of cases()) {
      const res = await (api() as any)[method](path).set(auth(bob)).send(body);
      expect(res.status, `${method.toUpperCase()} ${path}`).toBe(404);
    }
  });

  it("does not expose Org A's issue through Bob's own org", async () => {
    const res = await api().get(`/orgs/${orgB}/issues/${issueA}`).set(auth(bob));
    expect(res.status).toBe(404);
  });

  it("does not list Org A's issues in Bob's org", async () => {
    const res = await api().get(`/orgs/${orgB}/issues`).set(auth(bob));
    expect(res.body.items).toEqual([]);
  });

  it("refuses an issue that points at another org's project", async () => {
    const res = await api()
      .post(`/orgs/${orgB}/issues`).set(auth(bob)).send({ projectId: projectA, title: "x" });
    expect(res.status).toBe(404);
  });
});

describe("database isolation, even if application code is wrong", () => {
  it("shows no rows when no tenant is set", async () => {
    expect(await prisma.project.findMany()).toEqual([]);
    expect(await prisma.issue.findMany()).toEqual([]);
  });

  it("refuses writes when no tenant is set", async () => {
    await expect(prisma.project.create({ data: { orgId: orgA, name: "sneaky" } })).rejects.toThrow();
  });

  it("shows only the current tenant's rows", async () => {
    const rows = await withTenant(orgA, (tx) => tx.project.findMany());
    expect(rows.map((r) => r.id)).toEqual([projectA]);
  });

  it("blocks a cross-tenant reference with the composite foreign key", async () => {
    await expect(
      withTenant(orgA, (tx) => tx.issue.create({ data: { orgId: orgA, projectId: projectB, title: "x" } })),
    ).rejects.toThrow();
  });
});