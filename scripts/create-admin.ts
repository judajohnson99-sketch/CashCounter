/**
 * Create an admin account. This is the only way to get role=admin; signup always creates role=user.
 *
 *   ADMIN_PASSWORD='...' npm run admin:create -- --email admin@example.com
 *   npm run admin:create -- --email existing@example.com --promote
 *
 * The password is read from ADMIN_PASSWORD (or stdin when piped) so it never appears in shell history args.
 */
import "dotenv/config";
import { parseArgs } from "node:util";
import { createDb } from "../src/db/client";
import { createAdmin } from "../src/modules/auth/service";
import { emailSchema, newPasswordSchema } from "../src/modules/auth/domain/validation";

async function readStdin(): Promise<string> {
  if (process.stdin.isTTY) return "";
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString("utf8").trim();
}

const { values } = parseArgs({ options: { email: { type: "string" }, promote: { type: "boolean", default: false } } });
const email = emailSchema.safeParse(values.email ?? "");
if (!email.success) {
  console.error("Usage: npm run admin:create -- --email <email> [--promote]");
  process.exit(1);
}
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

let password = "";
if (!values.promote) {
  password = process.env.ADMIN_PASSWORD ?? (await readStdin());
  const ok = newPasswordSchema.safeParse(password);
  if (!ok.success) {
    console.error(`Provide a valid password via ADMIN_PASSWORD or stdin: ${ok.error.issues[0]?.message}`);
    process.exit(1);
  }
}

const { db, close } = createDb(url, { max: 1 });
try {
  const res = await createAdmin({ db, now: () => new Date() }, email.data, password, { promoteExisting: values.promote });
  console.log(res.created ? `Created admin ${email.data} (${res.id})` : `Promoted ${email.data} to admin (${res.id})`);
} catch (err) {
  console.error((err as Error).message);
  process.exitCode = 1;
} finally {
  await close();
}
