import express from "express";
import { prisma } from "./db/prisma";

export const app = express();
app.use(express.json());

app.get("/health", async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ message: 'Server is running!!' });
});