import type { Request, Response } from "express";
import { credentials } from "./auth.schema";
import * as auth from "./auth_service";

const cookie = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/auth",
};

function sendTokens(res: Response, t: { accessToken: string; refreshToken: string }) {
  res.cookie("refreshToken", t.refreshToken, { ...cookie, maxAge: auth.REFRESH_TTL });
  res.json({ accessToken: t.accessToken });
}

export async function register(req: Request, res: Response) {
  res.status(201).json(await auth.register(credentials.parse(req.body)));
}

export async function login(req: Request, res: Response) {
  sendTokens(res, await auth.login(credentials.parse(req.body)));
}

export async function refresh(req: Request, res: Response) {
  sendTokens(res, await auth.refresh(req.cookies.refreshToken ?? ""));
}

export async function logout(req: Request, res: Response) {
  await auth.logout(req.cookies.refreshToken ?? "");
  res.clearCookie("refreshToken", cookie).status(204).end();
}