import { afterAll } from "vitest";
import { prisma } from "../src/db/prisma";
import { closeDb } from "./helpers";

afterAll(async () => {
  await prisma.$disconnect();
  await closeDb();
});