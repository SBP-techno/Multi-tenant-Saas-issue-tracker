import express from "express";
import { prisma } from "./db/prisma";
import cookieParser from 'cookie-parser';
import { authRouter } from "./modules/auth/auth.routes";
import { orgsRouter } from "./modules/orgs/orgs.routes";
import { acceptInviteRouter } from "./modules/invites/invites.routes";
import { errorHandler } from "./middleware/errorHandler";


export const app = express();
app.use(express.json());
app.use(cookieParser());
app.use("/auth", authRouter);
app.use("/orgs", orgsRouter);
app.use("/invites", acceptInviteRouter);
// app.use("/projects", projectsRouter);

app.get("/health", async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ message: 'Server is running!!' });
});
app.use(errorHandler);