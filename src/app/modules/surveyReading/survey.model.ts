/* eslint-disable @typescript-eslint/no-explicit-any */
// modules/surveyReading/survey.model.ts
import { Schema, model } from "mongoose";
import type { ISurveyReading } from "./survey.interface";

const surveySchema = new Schema<ISurveyReading>(
  {
    project: { 
      type: Schema.Types.ObjectId, 
      ref: 'Project', 
      required: true 
    },
    section: { 
      type: Schema.Types.ObjectId, 
      ref: 'Section', 
      required: true 
    },
    target: { 
      type: Schema.Types.ObjectId, 
      ref: 'Target', 
      required: true 
    },
    company: { 
      type: Schema.Types.ObjectId, 
      ref: 'Company', 
      required: true 
    },
    surveyDate: { 
      type: Date, 
      required: true,
    },
    baseReadings: {
      easting: { type: Number, required: true },
      northing: { type: Number, required: true },
      level: { type: Number, required: true },
    },
    surveyReadings: {
      easting: { type: Number, required: true },
      northing: { type: Number, required: true },
      level: { type: Number, required: true },
    },
    movementFromBase: {
      easting: { type: Number, required: true },
      northing: { type: Number, required: true },
      level: { type: Number, required: true },
    },
    movementFromPrevious: {
      easting: { type: Number, default: 0 },
      northing: { type: Number, default: 0 },
      level: { type: Number, default: 0 },
    },
    ragStatus: {
      easting: { 
        type: String, 
        enum: ['green', 'amber', 'red'], 
        required: true,
        default: 'green'
      },
      northing: { 
        type: String, 
        enum: ['green', 'amber', 'red'], 
        required: true,
        default: 'green'
      },
      level: { 
        type: String, 
        enum: ['green', 'amber', 'red'], 
        required: true,
        default: 'green'
      },
    },
    createdBy: { 
      type: Schema.Types.ObjectId, 
      ref: 'User', 
      required: true 
    },
    isDeleted: { 
      type: Boolean, 
      default: false,
      index: true 
    },
    deletedAt: { 
      type: Date, 
      default: null 
    },
  },
  { timestamps: true }
);

// Indexes for better performance
surveySchema.index({ project: 1, surveyDate: -1 });
surveySchema.index({ target: 1, surveyDate: -1 });
surveySchema.index({ company: 1, isDeleted: 1 });
surveySchema.index({ surveyDate: 1 });

// Pre-find hook to exclude soft-deleted
surveySchema.pre(/^find/, function(this: any) {
  this.where({ isDeleted: false });
});

export const SurveyReading = model<ISurveyReading>("SurveyReading", surveySchema);