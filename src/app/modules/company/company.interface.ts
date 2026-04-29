import mongoose from "mongoose";

export interface ICompany {
  _id: mongoose.Types.ObjectId;

  name: string;
  email: string;

  phone?: string;
  website?: string;
  address?: string;

  logo?: string | null;

  isActive: boolean;

  createdBy: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId | null;

  reportBranding?: {
    companyNameOnReport?: string;
    tagline?: string;
  };

  createdAt: Date;
  updatedAt: Date;
}