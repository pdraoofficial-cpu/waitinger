import nodemailer from "nodemailer";

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
        : undefined,
    });
  }
  return transporter;
}

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

// Sends via SMTP when configured. Without SMTP credentials (default in
// this dev environment) the message is logged to the server console
// instead of silently failing, so OTP flows stay usable without secrets.
export async function sendEmail(input: SendEmailInput): Promise<void> {
  const client = getTransporter();

  if (!client) {
    console.log(
      `[mailer] SMTP not configured — logging email instead of sending.\n` +
        `  To: ${input.to}\n  Subject: ${input.subject}\n  ${input.text}`
    );
    return;
  }

  await client.sendMail({
    from: process.env.SMTP_FROM ?? "no-reply@example.com",
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });
}
