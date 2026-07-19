import nodemailer from "nodemailer";
import { env } from "../config/env";

const transporter = nodemailer.createTransport({
  host: env.email.host,
  port: env.email.port,
  secure: env.email.port === 465,
  auth: {
    user: env.email.user,
    pass: env.email.password,
  },
});

export async function sendEmail(to: string, subject: string, html: string) {
  await transporter.sendMail({
    from: env.email.from,
    to,
    subject,
    html,
  });
}

export function otpEmailTemplate(code: string, purposeLabel: string) {
  return `
    <div style="font-family: sans-serif; max-width: 420px; margin: 0 auto;">
      <h2 style="color:#1e3a5f;">${purposeLabel}</h2>
      <p>Use this code to continue. It expires in 5 minutes.</p>
      <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 24px 0;">${code}</p>
      <p style="color:#777; font-size: 13px;">If you didn't request this, you can safely ignore this email.</p>
    </div>
  `;
}
