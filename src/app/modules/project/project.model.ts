import { model, Schema } from "mongoose";
import {
  ProjectStatus,
  type IProject,
  type IThresholds,
} from "./project.interface";

const thresholdSchema = new Schema<IThresholds>(
  {
    eastingWarning: { type: Number, required: true },
    northingWarning: { type: Number, required: true },
    levelWarning: { type: Number, required: true },
    eastingAlert: { type: Number, required: true },
    northingAlert: { type: Number, required: true },
    levelAlert: { type: Number, required: true },
  },
  { _id: false },
);

const projectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    reference: { type: String, trim: true },
    frequency: { type: String },
    instrumentation: { type: String },
    thresholds: { type: thresholdSchema, default: () => ({}) },
    additionalInfo: { type: String },
    address: { type: String, trim: true, default: null },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    company: { type: Schema.Types.ObjectId, ref: "Company", required: true },
    status: {
      type: String,
      enum: Object.values(ProjectStatus),
      default: ProjectStatus.LIVE,
    },
    archivedAt: { type: Date, default: null },
    archivedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    hasBaseReadings: { type: Boolean, default: false },
    lastSurveyDate: { type: Date, default: null },
    surveyCount: { type: Number, default: 0 },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  },
);

export const Project = model<IProject>("Project", projectSchema);
