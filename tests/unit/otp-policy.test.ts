import { describe, expect, it } from "vitest";
import { adminPhones, blocksStaffSignIn, onScreenCodesOnLiveSite, roleForSignIn } from "@/lib/auth/otp-policy";

const live = { NODE_ENV: "production", OTP_PROVIDER: "console", ALLOW_CONSOLE_OTP: "true" };

describe("SEC-001: staff sign-in with on-screen codes", () => {
  it("detects on-screen codes only in a production build that allows them", () => {
    expect(onScreenCodesOnLiveSite(live)).toBe(true);
    expect(onScreenCodesOnLiveSite({ ...live, OTP_PROVIDER: undefined })).toBe(true);
    expect(onScreenCodesOnLiveSite({ ...live, NODE_ENV: "development" })).toBe(false);
    expect(onScreenCodesOnLiveSite({ ...live, ALLOW_CONSOLE_OTP: "false" })).toBe(false);
    expect(onScreenCodesOnLiveSite({ ...live, OTP_PROVIDER: "msg91" })).toBe(false);
  });

  it("blocks admins and moderators on a live site with on-screen codes", () => {
    expect(blocksStaffSignIn("admin", live)).toBe(true);
    expect(blocksStaffSignIn("moderator", live)).toBe(true);
    expect(blocksStaffSignIn("parent", live)).toBe(false);
  });

  it("lets staff sign in locally and with a real provider", () => {
    expect(blocksStaffSignIn("admin", { ...live, NODE_ENV: "development" })).toBe(false);
    expect(blocksStaffSignIn("admin", { ...live, OTP_PROVIDER: "twilio" })).toBe(false);
  });

  it("treats a new ADMIN_PHONES number as staff before the account exists", () => {
    const env = { ...live, ADMIN_PHONES: " +919999900000 , +919999911111 " };
    expect(adminPhones(env)).toEqual(["+919999900000", "+919999911111"]);
    expect(roleForSignIn("+919999911111", undefined, env)).toBe("admin");
    expect(roleForSignIn("+919876500000", undefined, env)).toBe("parent");
    expect(roleForSignIn("+919999911111", "parent", env)).toBe("parent");
    expect(blocksStaffSignIn(roleForSignIn("+919999911111", undefined, env), env)).toBe(true);
  });
});
