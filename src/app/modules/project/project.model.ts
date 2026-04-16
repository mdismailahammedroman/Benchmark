import mongoose, { Schema } from "mongoose";
import { ProjectStatus, type IProject } from "./project.interface";

// 🔹 Reusable Schemas

const readingSchema = new Schema(
  {
    E: { type: Number, required: true },
    N: { type: Number, required: true },
    Z: { type: Number, required: true },
  },
  { _id: false }
);

const movementSchema = new Schema(
  {
    E: { type: Number, required: true },
    N: { type: Number, required: true },
    Z: { type: Number, required: true },
  },
  { _id: false }
);

const targetSchema = new Schema(
  {
    targetName: { type: String, required: true },

    readings: {
      type: readingSchema,
      required: true,
    },

    movementFromBase: {
      type: movementSchema,
      required: true,
    },

    movementFromPrevious: {
      type: movementSchema,
      required: true,
    },
  },
  { _id: false }
);

const sectionSchema = new Schema(
  {
    sectionName: { type: String, required: true },

    targets: {
      type: [targetSchema],
      default: [],
    },
  },
  { _id: false }
);

const warningAlertSchema = new Schema(
  {
    easting: { type: Number, required: true },
    northing: { type: Number, required: true },
    level: { type: Number, required: true },
  },
  { _id: false }
);

const baselineSchema = new Schema(
  {
    pointId: { type: String, required: true },
    E: { type: Number, required: true },
    N: { type: Number, required: true },
    Z: { type: Number, required: true },
  },
  { _id: false }
);

// 🔹 Main Project Schema

const projectSchema = new Schema<IProject>(
  {
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },

    projectName: { type: String, required: true },
    reference: { type: String, required: true },

    frequency: { type: String, required: true },
    instrumentation: { type: String, required: true },

    warning: {
      type: warningAlertSchema,
      required: true,
    },

    alert: {
      type: warningAlertSchema,
      required: true,
    },

    sections: {
      type: [sectionSchema],
      default: [],
    },

    projectStatus: {
      type: String,
      enum: Object.values(ProjectStatus),
      default: ProjectStatus.PENDING,
    },

    baselineData: {
      type: [baselineSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// 🔹 Optional Index (Performance)
projectSchema.index({ clientId: 1 });
projectSchema.index({ projectStatus: 1 });

// 🔹 Export Model
export const Project = mongoose.model<IProject>("Project", projectSchema);