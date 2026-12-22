// Nahid Shopping Bd — Third-Party Integration Clients (Steadfast, Telegram, SMS, Cloudflare)
import { escapeText } from "./security";

export async function bookSteadfastParcel(input: {
  invoice: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  cod_amount: number;
  note?: string;
}) {
  const res = await fetch("https://portal.packzy.com/api/v1/create_order", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Api-Key": process.env.STEADFAST_API_KEY || "",
      "Secret-Key": process.env.STEADFAST_SECRET_KEY || "",
    },
    body: JSON.stringify(input),
  });
  return res.json();
}

export async function sendTelegramOrderAlert(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return { skipped: true };
  // Escape HTML special characters so user input cannot inject Telegram HTML tags
  const safeText = escapeText(text);
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: safeText, parse_mode: "HTML" }),
  });
  return res.json();
}

export async function verifyCloudflareTurnstile(token: string, ip?: string) {
  const secret = process.env.CLOUDFLARE_TURNSTILE_SECRET;
  if (!secret) {
    // Fail-closed in production!
    if (process.env.NODE_ENV === "production") return false;
    return Boolean(token);
  }
  if (!token) return false;
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.append("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
  });
  const data = (await res.json().catch(() => ({ success: false }))) as { success: boolean };
  return Boolean(data.success);
}

export async function sendBanglaSms(phone: string, message: string) {
  const apiKey = process.env.SMS_GATEWAY_API_KEY;
  const senderId = process.env.SMS_SENDER_ID;
  if (!apiKey || !senderId) return { skipped: true };
  const endpoint = process.env.SMS_GATEWAY_URL || "https://api.sms-provider.example/send";
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ api_key: apiKey, senderid: senderId, number: phone, message }),
  });
  return res.json();
}
