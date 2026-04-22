/* eslint-disable @typescript-eslint/no-explicit-any */
// modules/sections/section.model.ts
import mongoose, { Schema, model } from "mongoose";
import type { ISection } from "./section.interface";

const sectionSchema = new Schema<ISection>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ✅ This works in most cases
sectionSchema.pre(/^find/, function(this: any) {
  this.where({ isDeleted: false });
});

export const Section = model<ISection>("Section", sectionSchema);