/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Schema } from "mongoose";
import {
  userRole,
  UserStatus,
  type IAuthProvider,
  type IUser,
} from "./user.interface";

const authProviderSchema = new Schema<IAuthProvider>(
  {
    provider: { type: String, required: true },
    providerId: { type: String, required: true },
  },
  { _id: false },
);

const userSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    // ✅ All companies user is part of
    activeCompanies: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Company",
      },
    ],

    // ✅ Currently selected company
    currentCompany: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      default: null,
    },

    role: {
      type: String,
      enum: Object.values(userRole),
      default: userRole.USER,
      index: true,
    },
    isVerified: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: Object.values(UserStatus),
      default: UserStatus.PENDING,
    },
    authProvider: authProviderSchema,
    profilePicture: String,
    lastLogin: Date,
    address: String,
    phoneNumber: String,
    updatedBy: String,
  },
  { timestamps: true },
);

// Exclude soft-deleted users from all queries
userSchema.pre(/^find/, function (this: mongoose.Query<any, any>) {
  this.where({ isDeleted: false });
});

export const User = mongoose.model<IUser>("User", userSchema);
