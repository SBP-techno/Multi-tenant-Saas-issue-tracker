import { beforeEach, describe, expect, it } from "vitest";
import {
  addMember, api, auth, createIssue, createOrg, createProject, resetDb, signup, sql,
} from "./helpers";

beforeEach(resetDb);

describe("concurrency", () => {
  it("lets exactly one of four parallel edits win", async () => {
    const owner = await signup("owner");
    const orgId = await createOrg(owner);
    const issue = await createIssue(owner, orgId, await createProject(owner, orgId));
    const url = `/orgs/${orgId}/issues/${issue.id}`;

    const results = await Promise.all(
      ["A", "B", "C", "D"].map((title) =>
        api().patch(url).set(auth(owner)).send({ title, version: issue.version }),
      ),
    );
    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409, 409]);
  });

  it("never leaves an organisation without an Owner", async () => {
    const a = await signup("a");
    const b = await signup("b");
    const orgId = await createOrg(a);
    await addMember(orgId, b.id, "OWNER");

    const results = await Promise.all([
      api().patch(`/orgs/${orgId}/members/${b.id}`).set(auth(a)).send({ role: "MEMBER" }),
      api().patch(`/orgs/${orgId}/members/${a.id}`).set(auth(b)).send({ role: "MEMBER" }),
    ]);

    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    const [{ count }] = await sql(`SELECT count(*)::int AS count FROM "Membership" WHERE "orgId" = $1 AND role = 'OWNER'`, [orgId]);
    expect(count).toBe(1);
  });
});