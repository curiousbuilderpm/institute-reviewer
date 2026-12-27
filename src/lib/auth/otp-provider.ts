import "server-only";

/**
 * OTP delivery adapters. Choose with OTP_PROVIDER:
 *  - console   (default, dev only): logs the code and surfaces it in the UI.
 *  - msg91     SMS + WhatsApp via MSG91 (DLT-registered template required in India).
 *  - twilio    Twilio Verify (SMS or WhatsApp channel).
 * Each adapter is a thin HTTP call so no vendor SDK is bundled.
 */
export type OtpChannel = "sms" | "whatsapp";
export type SendResult = { ok: true; devCode?: string } | { ok: false; error: string };

export async function sendOtp(phoneE164: string, code: string, channel: OtpChannel): Promise<SendResult> {
  const provider = process.env.OTP_PROVIDER ?? "console";
  try {
    if (provider === "console") {
      if (process.env.NODE_ENV === "production" && process.env.ALLOW_CONSOLE_OTP !== "true") {
        return { ok: false, error: "OTP provider not configured" };
      }
      console.info(`[otp:console] ${channel} → ${phoneE164.slice(0, 5)}••••• code=${code}`);
      return { ok: true, devCode: code };
    }
    if (provider === "msg91") {
      const res = await fetch("https://control.msg91.com/api/v5/otp", {
        method: "POST",
        headers: { "content-type": "application/json", authkey: process.env.MSG91_AUTH_KEY ?? "" },
        body: JSON.stringify({
          template_id:
            channel === "whatsapp" ? process.env.MSG91_WHATSAPP_TEMPLATE_ID : process.env.MSG91_SMS_TEMPLATE_ID,
          mobile: phoneE164.replace("+", ""),
          otp: code,
        }),
        signal: AbortSignal.timeout(8000),
      });
      return res.ok ? { ok: true } : { ok: false, error: `msg91 ${res.status}` };
    }
    if (provider === "twilio") {
      const sid = process.env.TWILIO_ACCOUNT_SID ?? "";
      const token = process.env.TWILIO_AUTH_TOKEN ?? "";
      const from = channel === "whatsapp" ? `whatsapp:${process.env.TWILIO_WHATSAPP_FROM}` : process.env.TWILIO_SMS_FROM;
      const to = channel === "whatsapp" ? `whatsapp:${phoneE164}` : phoneE164;
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: "POST",
        headers: {
          authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
          "content-type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ From: from ?? "", To: to, Body: `${code} is your Shala verification code. Valid for 10 minutes. Do not share it.` }),
        signal: AbortSignal.timeout(8000),
      });
      return res.ok ? { ok: true } : { ok: false, error: `twilio ${res.status}` };
    }
    return { ok: false, error: `Unknown OTP_PROVIDER ${provider}` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "send failed" };
  }
}
