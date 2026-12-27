import { execSync } from "node:child_process";

export default function setup() {
    for (const key of ["DATABASE_URL", "APP_DATABASE_URL"]) {
        const db = new URL(process.env[key] ?? "http://x/").pathname;
        if (!/[-_]test$/.test(db)) throw new Error(`Refusing to run tests: ${key} points at ${db}`);
    }
    execSync("npx prisma migrate deploy", { stdio: "inherit" });
}