import { z } from "zod";

export const credentials = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8).max(128),
});
export type Credentials = z.infer<typeof credentials>;