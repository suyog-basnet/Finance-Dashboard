import crypto from "crypto";

// Refresh tokens are long random JWTs, so a deterministic SHA-256 hash (rather
// than bcrypt) is used for storage: it lets us look a token up directly by
// its hash instead of bcrypt-comparing against every stored row.
export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}
