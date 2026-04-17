import { Schema, model } from "mongoose";
import type { ICompany } from "./company.interface";

const companySchema = new Schema<ICompany>(
  {
    name: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
      maxlength: 100,
    },

    email: {
      type: String,
      required: [true, "Company email is required"],
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      trim: true,
      maxlength: 20,
    },

    website: {
      type: String,
      trim: true,
    },

    address: {
      type: String,
      trim: true,
      maxlength: 300,
    },

    logo: {
      type: String,
      default: null,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    reportBranding: {
      companyNameOnReport: {
        type: String,
        trim: true,
      },
      tagline: {
        type: String,
        trim: true,
      },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ✅ virtual id
companySchema.virtual("id").get(function () {
  return this._id.toString();
});


// indexes
companySchema.index({ name: "text" });
companySchema.index({ isActive: 1 });



export const Company = model<ICompany>("Company", companySchema);