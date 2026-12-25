import { Router } from "express";
import * as c from "./auth.controller";

export const authRouter = Router();
authRouter.post("/register", c.register);
authRouter.post("/login", c.login);
authRouter.post("/refresh", c.refresh);
authRouter.post("/logout", c.logout);   