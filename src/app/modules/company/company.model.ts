import { Schema, model} from "mongoose";
import type { ICompany } from "./company.interface";

const companySchema = new Schema<ICompany>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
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
      index: true,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    reportBranding: {
      companyNameOnReport: String,
      tagline: String,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: function (_doc, ret) {
        ret.id = ret._id.toString(); // safe
      },
    },
    toObject: {
      virtuals: true,
      versionKey: false,
      transform: function (_doc, ret) {
        ret.id = ret._id.toString();
      },
    },
  }
);

// indexes
companySchema.index({ name: "text" });

export const Company = model<ICompany>("Company", companySchema);