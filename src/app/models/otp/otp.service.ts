import { redisClient } from "../../config/redis.config.ts";
import bcrypt from "bcrypt";

const MAX_ATTEMPTS = 5;

const getKey = (email: string, purpose: string) => `otp:${purpose}:${email}`;

export const storeOtp = async (
  email: string,
  otp: string,
  purpose: string,
  ttl = 300
) => {
  const otpHash = await bcrypt.hash(otp, 10);

  const record = {
    email,
    purpose,
    otpHash,
    expiresAt: Date.now() + ttl * 1000,
    attempts: 0,
    lastSentAt: Date.now(),
  };

  await redisClient.setEx(getKey(email, purpose), ttl, JSON.stringify(record));
};

export const verifyOtp = async (
  email: string,
  otp: string,
  purpose: string
) => {
  const key = getKey(email, purpose);
  const data = await redisClient.get(key);

  if (!data) return false;

  const record = JSON.parse(data);

  // Expired check
  if (Date.now() > record.expiresAt) {
    await redisClient.del(key);
    return false;
  }

  // Attempt limit
  if (record.attempts >= MAX_ATTEMPTS) {
    await redisClient.del(key);
    return false;
  }

  const isMatch = await bcrypt.compare(otp, record.otpHash);

  if (!isMatch) {
    record.attempts += 1;
    await redisClient.setEx(key, 300, JSON.stringify(record));
    return false;
  }

  // Success → delete OTP
  await redisClient.del(key);
  return true;
};

export const otpServices = {
  storeOtp,
  verifyOtp,
};