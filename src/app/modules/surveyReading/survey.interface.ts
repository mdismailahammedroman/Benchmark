// modules/surveyReading/survey.interface.ts
import type mongoose from "mongoose";

export interface ISurveyReading {
  _id: mongoose.Types.ObjectId;
  project: mongoose.Types.ObjectId;
  section: mongoose.Types.ObjectId;
  target: mongoose.Types.ObjectId;
  company: mongoose.Types.ObjectId;
  surveyDate: Date;
  baseReadings: {
    easting: number;
    northing: number;
    level: number;
  };
  surveyReadings: {
    easting: number;
    northing: number;
    level: number;
  };
  movementFromBase: {
    easting: number;
    northing: number;
    level: number;
  };
  movementFromPrevious?: {
    easting: number;
    northing: number;
    level: number;
  };
  ragStatus: {
    easting: "green" | "amber" | "red";
    northing: "green" | "amber" | "red";
    level: "green" | "amber" | "red";
  };
  createdBy: mongoose.Types.ObjectId;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateSurveyReadingPayload {
  target: string;
  surveyDate: string | Date;
  easting: number;
  northing: number;
  level: number;
}

export interface IUpdateSurveyReadingPayload {
  surveyDate?: string | Date;
  easting?: number;
  northing?: number;
  level?: number;
}

export interface IBulkSurveyReadingPayload {
  surveyDate: string | Date;
  readings: Array<{
    target: string;
    easting: number;
    northing: number;
    level: number;
  }>;
}