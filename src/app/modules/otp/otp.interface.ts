// otp/otp.types.ts
export type OtpPurpose = "NEW_USER_VERIFY" | "FORGOT_PASSWORD" |  "NEW_DEVICE_LOGIN" | "RESET_PASSWORD";

export interface OtpRecord {
  email: string;
  purpose: OtpPurpose;
  otpHash: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

export interface SendOtpPayload {
  email: string;
  purpose: OtpPurpose;
  name?: string;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
  purpose: OtpPurpose;
}

export interface OtpRecord {
  email: string;
  purpose: OtpPurpose;
  otpHash: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

export interface SendOtpPayload {
  email: string;
  purpose: OtpPurpose;
  name?: string;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
  purpose: OtpPurpose;
}