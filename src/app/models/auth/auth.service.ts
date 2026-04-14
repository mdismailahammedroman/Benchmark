import bcrypt from "bcrypt";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../../helpers/AppError.ts";
import { User } from "../user/user.model.ts";
import { sendEmail } from "../../utils/email.utils.ts";
import { envVar } from "../../config/envVar.ts";
import { getKey, normalizeEmail, OTP_TTL } from "../otp/otp.service.ts";
import { redisClient } from "../../config/redis.config.ts";
import { generateOTP } from "../../utils/OtpHelpers.ts";
import type { OtpPurpose, OtpRecord } from "../otp/otp.interface.ts";

/* =========================
   FORGOT PASSWORD OTP
========================= */

const forgotPassword = async (email: string) => {
  const cleanEmail = normalizeEmail(email);

  const user = await User.findOne({ email: cleanEmail });
  if (!user) throw new AppError(StatusCodes.NOT_FOUND, "User not found");

  const purpose: OtpPurpose = "FORGOT_PASSWORD";
  const key = getKey(cleanEmail, purpose);

  const existing = await redisClient.get(key);
  if (existing) {
    const parsed: OtpRecord = JSON.parse(existing);
    if (Date.now() - parsed.lastSentAt < 60000) {
      throw new AppError(StatusCodes.TOO_MANY_REQUESTS, "Wait 1 min");
    }
  }

  const otp = generateOTP();
  const otpHash = await bcrypt.hash(otp,  Number(envVar.BCRYPT_SALT_ROUNDS));

  const record: OtpRecord = {
    email: cleanEmail,
    purpose,
    otpHash,
    expiresAt: Date.now() + OTP_TTL * 1000,
    attempts: 0,
    lastSentAt: Date.now(),
  };

  await redisClient.setEx(key, OTP_TTL, JSON.stringify(record));

  await sendEmail(cleanEmail, "Reset Password OTP", "otp_forgot_password", {
    otp,
    email: cleanEmail,
    name: user.fullName || "User",
    appName: envVar.APP_NAME,
    logo: envVar.APP_LOGO,
    expiry: OTP_TTL / 60,
    year: new Date().getFullYear(),
  });

  return { success: true, message: "OTP sent" };
};
/* =========================
   RESET PASSWORD (OTP VERIFIED)
========================= */
const resetPassword = async (email: string, newPassword: string) => {
  const cleanEmail = normalizeEmail(email);

  const isVerified = await redisClient.get(`fp_verified:${cleanEmail}`);

  if (!isVerified) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "OTP not verified or expired");
  }

  const user = await User.findOne({ email: cleanEmail });

  if (!user) throw new AppError(StatusCodes.NOT_FOUND, "User not found");

  user.password = await bcrypt.hash(newPassword,  Number(envVar.BCRYPT_SALT_ROUNDS));
  await user.save();

  // ✅ clear flag after success
  await redisClient.del(`fp_verified:${cleanEmail}`);

  return {
    success: true,
    message: "Password reset successful",
  };
};
/* =========================
   CHANGE PASSWORD (LOGIN USER)
========================= */
const changePassword = async (
  userId: string,
  oldPassword: string,
  newPassword: string,
) => {
  const user = await User.findById(userId);

  if (!user) throw new AppError(StatusCodes.NOT_FOUND, "User not found");

  const match = await bcrypt.compare(oldPassword, user.password);
  if (!match)
    throw new AppError(StatusCodes.BAD_REQUEST, "Old password incorrect");

  user.password = await bcrypt.hash(newPassword,  Number(envVar.BCRYPT_SALT_ROUNDS));
  await user.save();

  await sendEmail(user.email, "Password Changed", "password_changed", {
    appName: envVar.APP_NAME,
    name: user.fullName,
    email: user.email,
    description: "Your password was changed",
    year: new Date().getFullYear(),
  });

  return { success: true, message: "Password changed" };
};

export const authServices = {
  forgotPassword,
  resetPassword,
  changePassword,
};
