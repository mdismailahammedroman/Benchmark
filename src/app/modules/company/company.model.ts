import { Schema, model } from "mongoose";
import type { ICompany } from "./company.interface";

const companySchema = new Schema<ICompany>(
  {
    companyName: { type: String, required: true },

        companyEmail: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },


    companyPhone: { type: String, required: true },

    companyWebsite: String,
    companyAddress: String,
    logo: String,
  },
  { timestamps: true },
);

export const Company = model<ICompany>("Company", companySchema);
