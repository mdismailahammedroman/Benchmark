import { Schema } from "mongoose";
import type { ISurveyReading } from "./survey.interface";
import mongoose from "mongoose";


const surveySchema = new Schema<ISurveyReading>(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    section: { type: Schema.Types.ObjectId, ref: 'Section', required: true },
    target: { type: Schema.Types.ObjectId, ref: 'Target', required: true },
    company: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    surveyDate: { type: Date, required: true },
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
      ragStatus: {
      easting: { type: String, enum: ['green', 'amber', 'red'], required: true },
      northing: { type: String, enum: ['green', 'amber', 'red'], required: true },
      level: { type: String, enum: ['green', 'amber', 'red'], required: true },
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    isDeleted: { type: Boolean, default: false },


  },
  { timestamps: true }
);





export const SurveyReading = mongoose.model<ISurveyReading>('SurveyReading', surveySchema);