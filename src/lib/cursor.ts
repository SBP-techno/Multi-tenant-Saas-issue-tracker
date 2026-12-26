import { z } from "zod";
import { AppError } from "./errors";

export function encodeCursor(createdAt: Date, id: string) {
  return Buffer.from(JSON.stringify([createdAt.toISOString(), id])).toString("base64url");
}

export function decodeCursor(cursor: string): { createdAt: Date; id: string } {
  try {
    const [t, id] = JSON.parse(Buffer.from(cursor, "base64url").toString());
    const createdAt = new Date(t);
    if (Number.isNaN(createdAt.getTime()) || !z.uuid().safeParse(id).success) throw new Error();
    return { createdAt, id };
  } catch {
    throw new AppError(400, "Invalid cursor");
  }
}