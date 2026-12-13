import { createHash } from "node:crypto";

/**
 * Computes a lowercase 64-character SHA-256 hex digest for the given plain password.
 */
export function hashPassword(plainPassword: string): string {
  return createHash("sha256").update(plainPassword, "utf8").digest("hex");
}
