import mongoose from "mongoose";

export enum userRole {
  ADMIN = "admin",
  USER = "user",
}

export enum UserStatus {
  ACTIVE = "active",
  PENDING = "pending",
  SUSPENDED = "suspended",
  BLOCKED = "blocked",
}

export interface IAuthProvider {
  provider: "credentials" | "google" | "facebook";
  providerId: string;
}

export interface IUser {
  _id: mongoose.Types.ObjectId;
  fullName: string;
  email: string;
  password: string;
  activeCompanies: mongoose.Types.ObjectId[];
  currentCompany: mongoose.Types.ObjectId | null;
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
  fullName?: string;
  phoneNumber?: string;
  address?: string;
  profilePicture?: string;
}
