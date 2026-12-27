import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

const pepper = () => process.env.AUTH_SECRET ?? "dev-only-insecure-secret-change-me";

export const sha256 = (v: string) => createHash("sha256").update(v + pepper()).digest("hex");
export const randomToken = () => randomBytes(32).toString("base64url");
export const sixDigitCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

export function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
