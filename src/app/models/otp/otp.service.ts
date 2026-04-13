import bcrypt from "bcrypt";
import { redisClient } from "../../config/redis.config.ts";
import { sendEmail } from "../../utils/email.utils.ts";
import { generateOTP } from "../../utils/OtpHelpers.ts";
import type { OtpPurpose, OtpRecord } from "./otp.interface.ts";


const MAX_ATTEMPTS = 5;
const OTP_TTL = 300; // 5 minutes expiry time for OTP

// Redis key format for OTP record
const getKey = (email: string, purpose: OtpPurpose) => `otp:${purpose}:${email}`;

// Store OTP in Redis and send email
export const storeOtp = async (email: string, purpose: OtpPurpose) => {
  const otp = generateOTP(); // Generate OTP
  const otpHash = await bcrypt.hash(otp, 10); // Hash the OTP for security
  const record: OtpRecord = {
    email,
    purpose,
    otpHash,
    expiresAt: Date.now() + OTP_TTL * 1000,
    attempts: 0,
    lastSentAt: Date.now(),
  };

  // Save the OTP record in Redis with TTL
  await redisClient.setEx(getKey(email, purpose), OTP_TTL, JSON.stringify(record));

  // Prepare data to send in the email
  const templateData = {
    otp,           // OTP to include in the email
    purpose,       // Purpose of the OTP (e.g., "FORGOT_PASSWORD")
  };

  // Send OTP email
  await sendEmail(email, "Your OTP Code", "otp", templateData); 

  return { message: "OTP sent successfully" };
};

// Verify OTP
export const verifyOtp = async (email: string, otp: string, purpose: OtpPurpose) => {
  const key = getKey(email, purpose);
  const data = await redisClient.get(key);

  if (!data) return { success: false, message: "OTP not found" };

  const record: OtpRecord = JSON.parse(data);

  // Check if OTP has expired
  if (Date.now() > record.expiresAt) {
    await redisClient.del(key); // Delete expired OTP record
    return { success: false, message: "OTP expired" };
  }

  // Rate limiting: Check if the maximum attempts have been reached
  if (record.attempts >= MAX_ATTEMPTS) {
    await redisClient.del(key);
    return { success: false, message: "Max attempts reached" };
  }

  // Compare the OTP provided by the user with the stored hash
  const isMatch = await bcrypt.compare(otp, record.otpHash);
  if (!isMatch) {
    record.attempts += 1; // Increment attempt count for failed attempts
    await redisClient.setEx(key, OTP_TTL, JSON.stringify(record)); // Re-extend TTL on failed attempt
    return { success: false, message: "Invalid OTP" };
  }

  // Success: Delete OTP record
  await redisClient.del(key);
  return { success: true, message: "OTP verified successfully" };
};

export const otpServices = {
  storeOtp,
  verifyOtp,
};