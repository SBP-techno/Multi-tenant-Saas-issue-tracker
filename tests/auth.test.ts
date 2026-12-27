import { beforeEach, describe, expect, it } from "vitest";
import { api, resetDb } from "./helpers";

const creds = { email: "a@test.com", password: "password123" };
beforeEach(resetDb);

describe("auth", () => {
  it("registers without leaking the password hash", async () => {
    const res = await api().post("/auth/register").send(creds);
    expect(res.status).toBe(201);
    expect(JSON.stringify(res.body)).not.toMatch(/hash|password/i);
  });

  it("rejects a duplicate email", async () => {
    await api().post("/auth/register").send(creds);
    expect((await api().post("/auth/register").send(creds)).status).toBe(409);
  });

  it("rejects a wrong password", async () => {
    await api().post("/auth/register").send(creds);
    const res = await api().post("/auth/login").send({ ...creds, password: "wrong-password" });
    expect(res.status).toBe(401);
  });

  it("blocks protected routes without a token", async () => {
    expect((await api().get("/orgs")).status).toBe(401);
  });

  it("lets a refresh token be used only once", async () => {
    await api().post("/auth/register").send(creds);
    const login = await api().post("/auth/login").send(creds);
    const cookie = (login.headers["set-cookie"] as unknown as string[]).map((c) => c.split(";")[0]);

    expect((await api().post("/auth/refresh").set("Cookie", cookie)).status).toBe(200);
    expect((await api().post("/auth/refresh").set("Cookie", cookie)).status).toBe(401);
  });
});