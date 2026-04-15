import mongoose, { Schema } from "mongoose";
import {
  userRole,
  UserStatus,
  type IAuthProvider,
  type IUser,
} from "./user.interface.ts";

const authProviderSchema = new mongoose.Schema<IAuthProvider>(
  {
    provider: { type: String, required: true },
    providerId: { type: String, required: true },
  },
  {
    _id: false,
    versionKey: false,
  },
);

const userSchema = new mongoose.Schema<IUser>(
  {
    fullName: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true, // Index the email for faster lookups
    },
    password: {
      type: String,
      required: true,
    },
    company: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
    role: {
      type: String,
      required: true,
      enum: Object.values(userRole) as string[],
      default: userRole.USER,
      index: true, // Index role for faster searches
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isDeleted: { type: Boolean, default: false },
    status: {
      type: String,
      enum: Object.values(UserStatus) as string[],
      default: UserStatus.PENDING,
    },

    authProvider: authProviderSchema,
    profilePicture: {
      type: String,
    },
    lastLogin: {
      type: Date,
    },
    address: {
      type: String,
    },
    phoneNumber: {
      type: String,
    },
    updatedBy: {
      type: String,
    },
  },
  { timestamps: true },
);

export const User = mongoose.model<IUser>("User", userSchema);
