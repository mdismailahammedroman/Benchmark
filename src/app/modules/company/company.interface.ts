import { Types } from "mongoose";

export interface ICompany {
  _id: Types.ObjectId;

  name: string;
  email: string;

  phone?: string;
  website?: string;
  address?: string;

  logo?: string | null;

  isActive: boolean;

  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId | null;

  reportBranding?: {
    companyNameOnReport?: string;
    tagline?: string;
  };

  createdAt: Date;
  updatedAt: Date;
}