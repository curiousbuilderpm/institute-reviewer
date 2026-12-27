/**
 * Who may sign in when the verification code is shown on screen (SEC-001, #7).
 *
 * The hosted feedback beta runs with OTP_PROVIDER=console + ALLOW_CONSOLE_OTP=true,
 * so anyone who types a number sees its code. That is acceptable for parent
 * accounts on fictional data, never for staff: admin and moderator numbers get no
 * code there. Staff moderate from `npm run dev` pointed at the same database, or
 * from the live site once a real SMS/WhatsApp provider is configured.
 *
 * Pure functions (no "server-only") so they can be unit-tested.
 */
type Env = Record<string, string | undefined>;
type Role = "parent" | "moderator" | "admin";

/** True when a production build shows sign-in codes on screen. */
export function onScreenCodesOnLiveSite(env: Env = process.env): boolean {
  return (
    env.NODE_ENV === "production" && (env.OTP_PROVIDER ?? "console") === "console" && env.ALLOW_CONSOLE_OTP === "true"
  );
}

/** Numbers that become admins on first sign-in. */
export function adminPhones(env: Env = process.env): string[] {
  return (env.ADMIN_PHONES ?? "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
}

/** Role of an existing account, or the role a new number would get. */
export function roleForSignIn(phoneE164: string, existingRole: Role | undefined, env: Env = process.env): Role {
  if (existingRole) return existingRole;
  return adminPhones(env).includes(phoneE164) ? "admin" : "parent";
}

/** True when this sign-in must be refused: a staff account on a live site with on-screen codes. */
export function blocksStaffSignIn(role: Role, env: Env = process.env): boolean {
  return role !== "parent" && onScreenCodesOnLiveSite(env);
}

export const STAFF_BLOCKED_MESSAGE = "This account can't sign in here.";
