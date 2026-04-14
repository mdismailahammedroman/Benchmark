/* eslint-disable @typescript-eslint/no-explicit-any */
import bcrypt from "bcrypt";
import { redisClient } from "../../config/redis.config.ts";
import { sendEmail } from "../../utils/email.utils.ts";
import type { OtpPurpose, OtpRecord } from "./otp.interface.ts";
import { User } from "../user/user.model.ts";
import { UserStatus } from "../user/user.interface.ts";
import { AppError } from "../../helpers/AppError.ts";
import { StatusCodes } from "http-status-codes";
import { generateOTP } from "../../utils/OtpHelpers.ts";

export const MAX_ATTEMPTS = 5;
export const OTP_TTL = 300;

export const normalizeEmail = (email: string) =>
  email.toLowerCase().trim();

export const getKey = (email: string, purpose: OtpPurpose) =>
  `otp:${normalizeEmail(email)}:${purpose}`;

/* =========================
   SEND OTP (NEW USER)
========================= */
const sendOtpForNewUser = async (email: string, purpose: OtpPurpose) => {
  const user = await User.findOne({ email });

  if (!user) throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  if (user.isVerified)
    throw new AppError(StatusCodes.BAD_REQUEST, "Already verified");
  if (user.status === UserStatus.ACTIVE)
    throw new AppError(StatusCodes.BAD_REQUEST, "Already active");

  const key = getKey(email, purpose);

  const existing = await redisClient.get(key);
  if (existing) {
    const parsed: OtpRecord = JSON.parse(existing);
    if (Date.now() - parsed.lastSentAt < 60000) {
      throw new AppError(StatusCodes.TOO_MANY_REQUESTS, "Wait 1 min");
    }
  }

  const otp = generateOTP();
  const otpHash = await bcrypt.hash(otp, 10);

  const record: OtpRecord = {
    email,
    purpose,
    otpHash,
    expiresAt: Date.now() + OTP_TTL * 1000,
    attempts: 0,
    lastSentAt: Date.now(),
  };

  await redisClient.setEx(key, OTP_TTL, JSON.stringify(record));

  await sendEmail(email, "Verify Account", "otp_verify_email", {
    otp,
    email,
    name: user.fullName || "User",
  });

  return { success: true, message: "OTP sent" };
};

/* =========================
   FORGOT PASSWORD OTP
========================= */



const sendWelcomeEmail = async (user: any) => {
  await sendEmail(
    user.email,
    `Welcome to ${user.fullName}`,
    "welcome_user",
    {
      appName: "Your App Name",
      name: user.fullName,
      email: user.email,
      description: "Your account has been successfully verified. Welcome aboard!",
      year: new Date().getFullYear(),
    }
  );
};
/* =========================
   VERIFY OTP (IMPORTANT FIX)
========================= */
const verifyOtp = async (
  email: string,
  otp: string,
  purpose: OtpPurpose
) => {
  const cleanEmail = normalizeEmail(email);

  if (purpose === "FORGOT_PASSWORD") {
    return verifyForgotPasswordOtp(cleanEmail, otp);
  }

  if (purpose !== "NEW_USER_VERIFY") {
    throw new AppError(StatusCodes.BAD_REQUEST, "Unsupported OTP purpose");
  }

  const key = getKey(cleanEmail, purpose);
  const data = await redisClient.get(key);

  if (!data) {
    return { success: false, message: "OTP not found" };
  }

  const record: OtpRecord = JSON.parse(data);

  if (Date.now() > record.expiresAt) {
    await redisClient.del(key);
    return { success: false, message: "OTP expired" };
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    await redisClient.del(key);
    return { success: false, message: "Max attempts reached" };
  }

  const isMatch = await bcrypt.compare(otp, record.otpHash);

  if (!isMatch) {
    record.attempts += 1;
    await redisClient.setEx(key, OTP_TTL, JSON.stringify(record));
    return { success: false, message: "Invalid OTP" };
  }

  // ✅ CLEAR OTP
  await redisClient.del(key);

  const user = await User.findOne({ email: cleanEmail });
  if (!user) return { success: false, message: "User not found" };

  user.isVerified = true;
  user.status = UserStatus.ACTIVE;
  await user.save();

await sendWelcomeEmail(user)
  return {
    success: true,
    message: "OTP verified",
  };
};

/* =========================
   NEW DEVICE LOGIN EMAIL
========================= */
const newDeviceLogin = async (
  email: string,
  deviceInfo: { ipAddress: string; userAgent: string }
) => {
  await sendEmail(email, "New Device Login", "otp_new_device_login", {
    description: `New login from IP: ${deviceInfo.ipAddress}`,
    email,
  });
};


const verifyForgotPasswordOtp = async (email: string, otp: string) => {
  const cleanEmail = normalizeEmail(email);
  const purpose: OtpPurpose = "FORGOT_PASSWORD";

  const key = getKey(cleanEmail, purpose);
  const data = await redisClient.get(key);

  if (!data) {
    throw new AppError(StatusCodes.BAD_REQUEST, "OTP not found");
  }

  const record: OtpRecord = JSON.parse(data);

  if (Date.now() > record.expiresAt) {
    await redisClient.del(key);
    throw new AppError(StatusCodes.BAD_REQUEST, "OTP expired");
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    await redisClient.del(key);
    throw new AppError(StatusCodes.BAD_REQUEST, "Too many attempts");
  }

  const isMatch = await bcrypt.compare(otp, record.otpHash);

  if (!isMatch) {
    record.attempts += 1;
    await redisClient.setEx(key, OTP_TTL, JSON.stringify(record));
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid OTP");
  }

  // ✅ VERIFIED FLAG
  await redisClient.setEx(`fp_verified:${cleanEmail}`, 300, "true");
  await redisClient.del(key);

  return {
    success: true,
    message: "OTP verified. You can reset password now",
  };
};

export const otpServices = {
  sendOtpForNewUser,

  verifyOtp,
  newDeviceLogin,
  verifyForgotPasswordOtp,
};
