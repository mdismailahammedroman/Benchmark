export enum userRole{
  ADMIN = "admin",
  USER = "user",
}

interface IUser {
  fullName: string;
  email: string;
  password: string;
  role: userRole;
  isVerified: boolean;
  isActive: boolean;
  isBlocked: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  profilePicture?: string;
  lastLogin?: Date;
  address?: string;
  phoneNumber?: string;
  updatedBy?: string;
}