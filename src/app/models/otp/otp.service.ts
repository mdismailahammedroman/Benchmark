import bcrypt from "bcrypt";
import { redisClient } from "../../config/redis.config.ts";
import { sendEmail } from "../../utils/email.utils.ts";
import { generateOTP } from "../../utils/OtpHelpers.ts";
import type { OtpPurpose, OtpRecord } from "./otp.interface.ts";
import { User } from "../user/user.model.ts";
import { UserStatus } from "../user/user.interface.ts";


const MAX_ATTEMPTS = 5;
const OTP_TTL = 300; // 5 minutes expiry time for OTP

// Redis key format for OTP record
const getKey = (email: string, purpose: OtpPurpose) => `otp:${purpose}:${email}`;

const storeOtp = async (email: string, purpose: OtpPurpose) => {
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

  // Prepare data for sending based on OTP purpose
  let templateData = {};
  let subject = "Your OTP Code"; // Default subject line
  let templateName = 'otp_general'; // Default template

  switch (purpose) {
    case "NEW_USER_VERIFY":
      templateData = {
        otp,
        purpose,
        description: "Use this OTP to verify your new account.",
      };
      subject = "Verify Your Account with OTP";
      templateName = "otp_new_user_verify"; // New user verification template
      break;
    case "FORGOT_PASSWORD":
      templateData = {
        otp,
        purpose,
        description: "Use this OTP to reset your password.",
      };
      subject = "Reset Your Password with OTP";
      templateName = "otp_forgot_password"; // Forgot password template
      break;
    case "VERIFY_EMAIL":
      templateData = {
        otp,
        purpose,
        description: "Use this OTP to verify your email address.",
      };
      subject = "Verify Your Email with OTP";
      templateName = "otp_verify_email"; // Verify email template
      break;
    case "NEW_DEVICE_LOGIN":
      templateData = {
        otp,
        purpose,
        description: "Use this OTP to log in from a new device.",
      };
      subject = "Login to Your Account from New Device with OTP";
      templateName = "otp_new_device_login"; // New device login template
      break;
    default:
      templateData = {
        otp,
        purpose,
        description: "Use this OTP for verification.",
      };
      subject = "OTP Verification";
      templateName = "otp_general"; // Default template
  }

  // Send OTP email with the specific template
  await sendEmail(email, subject, templateName, templateData);

  return { message: "OTP sent successfully" };
};

const sendOtpForNewUser=async()=>{

}
const forgotPassword=async()=>{

}
// VERIFY_EMAIL
const verifyEmail=async()=>{

}

const newDeviceLogin=async (email: string, deviceInfo: { ipAddress: string, userAgent: string }) => {
  const templateData = {
    description: `We noticed a login to your account from a new device. Device IP: ${deviceInfo.ipAddress}, User-Agent: ${deviceInfo.userAgent}. If this was you, no action is needed.`,
    email, // User's email to send the notification
  };

  const subject = "New Device Login Notification";
  const templateName = "otp_new_device_login";  // Use a specific template for new device login

  // Send the email to the user
  await sendEmail(email, subject, templateName, templateData);
};

// Verify OTP
 const newUserVerifyOtp = async (email: string, otp: string, purpose: OtpPurpose) => {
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

  // Update user status and isVerified after successful OTP verification
  const user = await User.findOne({ email });

  if (!user) {
    return { success: false, message: "User not found" };
  }

  // Update the user to make them active and verified
  user.status = UserStatus.ACTIVE;
  user.isVerified = true;

  // Save the updated user details
  await user.save();

  return { success: true, message: "OTP verified successfully and user is now active and verified" };
};

export const otpServices = {
  storeOtp,
  newUserVerifyOtp,
  sendOtpForNewUser,
  forgotPassword,
  verifyEmail,
  newDeviceLogin,

};