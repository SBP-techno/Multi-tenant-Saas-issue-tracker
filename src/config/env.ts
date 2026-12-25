import "dotenv/config";
import { z } from "zod";

export const env = z.object({
    DATABASE_URL: z.string().min(1),
    PORT: z.coerce.number().default(3000),
    JWT_SECRET: z.string().min(32),
    APP_DATABASE_URL: z.string().min(1)
}).parse(process.env);
