import { hash, verify } from "@node-rs/argon2";

/**
 * argon2id with OWASP-recommended minimums (m=19 MiB, t=2, p=1).
 * `algorithm: 2` is Algorithm.Argon2id (a const enum, which isolatedModules cannot import).
 */
const OPTIONS = { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export function hashPassword(password: string): Promise<string> {
  return hash(password, OPTIONS);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

let dummyHash: Promise<string> | undefined;
/** Verify against a throwaway hash so unknown-email logins take about as long as real ones. */
export async function burnPasswordVerification(password: string): Promise<void> {
  dummyHash ??= hashPassword("dummy-password-for-timing-equalization");
  await verifyPassword(await dummyHash, password);
}
