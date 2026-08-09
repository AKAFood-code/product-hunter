import { randomBytes, createHash } from "crypto";

export function generateToken() {
  const raw = `ph_live_${randomBytes(24).toString("hex")}`;
  const hash = hashToken(raw);
  return { raw, hash };
}

export function hashToken(raw: string) {
  return createHash("sha256").update(raw).digest("hex");
}
