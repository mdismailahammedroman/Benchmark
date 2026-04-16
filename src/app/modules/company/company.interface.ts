import { Document, Types } from "mongoose";

export interface ICompany extends Document {
  _id: Types.ObjectId;

  name: string;
  email: string;

  phone?: string;
  website?: string;
  address?: string;

  logo?: string | null;

  isActive: boolean;

  createdBy: Types.ObjectId;     // who created company
  updatedBy?: Types.ObjectId | null; // last updated by (user/admin)

  reportBranding?: {
    companyNameOnReport?: string;
    tagline?: string;
  };

  createdAt: Date;
  updatedAt: Date;
}