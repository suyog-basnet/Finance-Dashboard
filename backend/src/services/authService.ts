import { userRepository } from "../repositories/userRepository";
import { otpRepository } from "../repositories/otpRepository";
import { refreshTokenRepository } from "../repositories/refreshTokenRepository";
import { OTPPurpose } from "../entities/OTPCode";
import { UserRole } from "../entities/User";
import { hashPassword, comparePassword } from "../utils/password";
import { generateOtpCode, hashOtp, compareOtp, OTP_TTL_MINUTES, OTP_MAX_ATTEMPTS } from "../utils/otp";
import { sendEmail, otpEmailTemplate } from "../utils/email";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/jwt";
import { sha256 } from "../utils/hash";
import { ApiError } from "../utils/ApiError";
import ms from "../utils/ms";

interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

async function sendOtp(userId: string, email: string, purpose: OTPPurpose, subject: string) {
  await otpRepository.invalidateActiveForUser(userId, purpose);

  const code = generateOtpCode();
  const codeHash = await hashOtp(code);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

  await otpRepository.save(otpRepository.create({ userId, codeHash, purpose, expiresAt }));
  await sendEmail(email, subject, otpEmailTemplate(code, subject));
}

export const authService = {
  async register({ name, email, password }: RegisterInput) {
    const existing = await userRepository.findByEmail(email);
    if (existing) {
      throw ApiError.conflict("An account with this email already exists");
    }

    const passwordHash = await hashPassword(password);
    const user = await userRepository.save(
      userRepository.create({ name, email, passwordHash, role: UserRole.USER, isEmailVerified: false })
    );

    await sendOtp(user.id, user.email, OTPPurpose.EMAIL_VERIFICATION, "Verify your email");

    return { id: user.id, name: user.name, email: user.email };
  },

  async resendOtp(email: string, purpose: OTPPurpose = OTPPurpose.EMAIL_VERIFICATION) {
    const user = await userRepository.findByEmail(email);
    // Don't reveal whether the email exists — respond the same way either way.
    if (!user) return;
    if (purpose === OTPPurpose.EMAIL_VERIFICATION && user.isEmailVerified) return;

    const subject = purpose === OTPPurpose.EMAIL_VERIFICATION ? "Verify your email" : "Reset your password";
    await sendOtp(user.id, user.email, purpose, subject);
  },

  async verifyEmailOtp(email: string, code: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) throw ApiError.badRequest("Invalid email or code");
    if (user.isEmailVerified) throw ApiError.badRequest("Email is already verified");

    const otp = await otpRepository.findActiveForUser(user.id, OTPPurpose.EMAIL_VERIFICATION);
    if (!otp) throw ApiError.badRequest("No active code found. Please request a new one.");
    if (otp.expiresAt < new Date()) throw ApiError.badRequest("Code expired. Please request a new one.");
    if (otp.attempts >= OTP_MAX_ATTEMPTS) throw ApiError.badRequest("Too many attempts. Please request a new code.");

    const isValid = await compareOtp(code, otp.codeHash);
    if (!isValid) {
      await otpRepository.update({ id: otp.id }, { attempts: otp.attempts + 1 });
      throw ApiError.badRequest("Incorrect code");
    }

    await otpRepository.update({ id: otp.id }, { consumedAt: new Date() });
    await userRepository.update({ id: user.id }, { isEmailVerified: true });
  },

  async login(email: string, password: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) throw ApiError.unauthorized("Incorrect email or password");

    const isValid = await comparePassword(password, user.passwordHash);
    if (!isValid) throw ApiError.unauthorized("Incorrect email or password");

    if (!user.isEmailVerified) {
      throw ApiError.forbidden("Please verify your email before logging in");
    }

    return issueTokenPair(user.id, user.role);
  },

  async refresh(refreshToken: string) {
    let payload: { sub: string };
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw ApiError.unauthorized("Invalid or expired refresh token");
    }

    const tokenHash = sha256(refreshToken);
    const stored = await refreshTokenRepository.findByTokenHash(tokenHash);
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw ApiError.unauthorized("Refresh token has been revoked or expired");
    }

    const user = await userRepository.findOneBy({ id: payload.sub });
    if (!user) throw ApiError.unauthorized("User no longer exists");

    // Rotate: revoke the used token and issue a new pair, so a stolen
    // refresh token can only be replayed once before detection.
    await refreshTokenRepository.revoke(stored.id);
    return issueTokenPair(user.id, user.role);
  },

  async logout(refreshToken: string) {
    const tokenHash = sha256(refreshToken);
    const stored = await refreshTokenRepository.findByTokenHash(tokenHash);
    if (stored) await refreshTokenRepository.revoke(stored.id);
  },

  async forgotPassword(email: string) {
    await this.resendOtp(email, OTPPurpose.PASSWORD_RESET);
  },

  async resetPassword(email: string, code: string, newPassword: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) throw ApiError.badRequest("Invalid email or code");

    const otp = await otpRepository.findActiveForUser(user.id, OTPPurpose.PASSWORD_RESET);
    if (!otp) throw ApiError.badRequest("No active code found. Please request a new one.");
    if (otp.expiresAt < new Date()) throw ApiError.badRequest("Code expired. Please request a new one.");
    if (otp.attempts >= OTP_MAX_ATTEMPTS) throw ApiError.badRequest("Too many attempts. Please request a new code.");

    const isValid = await compareOtp(code, otp.codeHash);
    if (!isValid) {
      await otpRepository.update({ id: otp.id }, { attempts: otp.attempts + 1 });
      throw ApiError.badRequest("Incorrect code");
    }

    await otpRepository.update({ id: otp.id }, { consumedAt: new Date() });

    const passwordHash = await hashPassword(newPassword);
    await userRepository.update({ id: user.id }, { passwordHash });
  },
};

async function issueTokenPair(userId: string, role: UserRole) {
  const accessToken = signAccessToken({ sub: userId, role });
  const refreshToken = signRefreshToken({ sub: userId });

  await refreshTokenRepository.save(
    refreshTokenRepository.create({
      userId,
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(Date.now() + ms(process.env.JWT_REFRESH_EXPIRES_IN ?? "7d")),
    })
  );

  return { accessToken, refreshToken };
}
