import nodemailer from "nodemailer";
import { CARRIERS } from "~/shared/carriers";

export { CARRIERS };

export interface SMSResult {
  sid: string;
  status: string;
}

// Strip everything except digits from phone number
function digitsOnly(phone: string) {
  return phone.replace(/\D/g, "").slice(-10); // last 10 digits
}

export async function sendSMS(
  to: string,
  body: string,
  carrier?: string | null,
  senderName?: string | null
): Promise<SMSResult> {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;

  if (!gmailUser || !gmailPass || !carrier || !CARRIERS[carrier]) {
    console.log(`[SMS STUB] To: ${to} | Body: ${body}`);
    return { sid: `STUB_${Date.now()}`, status: "queued" };
  }

  const digits = digitsOnly(to);
  const gateway = CARRIERS[carrier].gateway;
  const toEmail = `${digits}@${gateway}`;

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: gmailUser, pass: gmailPass },
  });

  const displayName = senderName
    ? `${senderName} via LinguaText`
    : "LinguaText";

  // Carriers strip the From display name — prepend it to the body instead
  const smsBody = senderName ? `${senderName}: ${body}` : body;

  await transporter.sendMail({
    from: `"${displayName}" <${gmailUser}>`,
    to: toEmail,
    subject: "",
    text: smsBody,
    replyTo: `"${displayName}" <${gmailUser}>`,
  });

  console.log(`[SMS] Sent to ${toEmail}`);
  return { sid: `EMAIL_${Date.now()}`, status: "sent" };
}
