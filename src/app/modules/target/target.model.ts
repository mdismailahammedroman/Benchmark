/* eslint-disable @typescript-eslint/no-explicit-any */
// modules/target/target.model.ts
import { model, Schema } from "mongoose";
import type { ITarget } from "./target.interface";

const targetSchema = new Schema<ITarget>(
  {
    name: {
      type: String,
      required: [true, "Target name is required"],
      trim: true,
      maxlength: 100,
    },
    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    section: {
      type: Schema.Types.ObjectId,
      ref: "Section",
      required: true,
    },
    company: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    baseEasting: {
      type: Number,
      default: null,
    },
    baseNorthing: {
      type: Number,
      default: null,
    },
    baseLevel: {
      type: Number,
      default: null,
    },
    hasBaseReading: {
      type: Boolean,
      default: false,
    },
    firstSurveyedDate: {
      type: Date,
      default: null,
    },
    lastSurveyedDate: {
      type: Date,
      default: null,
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
  { timestamps: true },
);

// ✅ Pre-find hook to exclude soft-deleted targets
targetSchema.pre(/^find/, function (this: any) {
  this.where({ isDeleted: false });
});

// ✅ Index for better performance
targetSchema.index({ project: 1, section: 1, order: 1 });
targetSchema.index({ company: 1, isDeleted: 1 });
targetSchema.index({ name: 1, project: 1 }, { unique: true });

export const Target = model<ITarget>("Target", targetSchema);
