import type mongoose from "mongoose";



export interface ISurveyReading {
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
    northing: number
    level: number;
  };
  movementFromBase: {
    easting: number;
    northing: number;
    level: number;
  };
  createdBy: mongoose.Types.ObjectId;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateSurveyReadingPayload {
  target: string;
  section: string;   
  project: string;   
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
