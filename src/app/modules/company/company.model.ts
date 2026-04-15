import { Schema, model } from "mongoose";
import type { ICompany } from "./company.interface";


const companySchema = new Schema<ICompany>(
  {
    companyName: { type: String, required: true },
    companyEmail: { type: String, required: true, unique: true },
    companyPhone: { type: String, required: true },
    companyWebsite: { type: String },
    companyAddress: { type: String },
    logo: { type: String },
  },
  {
    timestamps: true,
  }
);

export const Company = model<ICompany>("Company", companySchema);