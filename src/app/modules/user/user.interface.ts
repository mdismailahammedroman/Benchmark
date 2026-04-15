import type mongoose from "mongoose";

export enum userRole {
  ADMIN = "admin",
  USER = "user",
}

export interface IAuthProvider {
  provider: "credentials" | "google" | "facebook";
  providerId: string;
}

export enum UserStatus {
  ACTIVE = "active",
  PENDING = "pending",
  SUSPENDED = "suspended",
  DELETED = "deleted",
  BLOCKED = "blocked",
}

export interface IUser {
  _id: string;
  fullName: string;
  email: string;
  password: string;

    company: mongoose.Types.ObjectId;

  role: userRole;
  isVerified: boolean;
  isDeleted: boolean;
  status: UserStatus;
  authProvider?: IAuthProvider;
  profilePicture?: string;
  lastLogin?: Date;
  address?: string;
  phoneNumber?: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUpdateUser {
  fullName: string;
  phoneNumber: string;
}
