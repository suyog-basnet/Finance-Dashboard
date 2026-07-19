import crypto from "crypto";
import bcrypt from "bcrypt";

const OTP_LENGTH = 6;
export const OTP_TTL_MINUTES = 5; // per spec: OTP expires after 5 minutes
export const OTP_MAX_ATTEMPTS = 5;

export function generateOtpCode(): string {
  const num = crypto.randomInt(0, 10 ** OTP_LENGTH);
  return String(num).padStart(OTP_LENGTH, "0");
}

export async function hashOtp(code: string): Promise<string> {
  return bcrypt.hash(code, 10);
}

export async function compareOtp(code: string, hash: string): Promise<boolean> {
  return bcrypt.compare(code, hash);
}
