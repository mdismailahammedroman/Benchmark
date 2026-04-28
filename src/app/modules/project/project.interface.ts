import mongoose from "mongoose";

export enum ProjectStatus {
  LIVE = "live",
  ARCHIVED = "archived",
}

export interface IThresholds {
  eastingWarning: number;
  northingWarning: number;
  levelWarning: number;
  eastingAlert: number;
  northingAlert: number;
  levelAlert: number;
}



export interface IProjectDrawing {
  name: string;
  url: string;
  type?: string;
  size?: number;
  uploadedAt: Date;
}

export interface IProject {
  name: string;
  reference?: string;
  frequency?: string;
  instrumentation?: string;

  thresholds: IThresholds;
  additionalInfo?: string;
  address?: string;
  owner: mongoose.Types.ObjectId;
  company: mongoose.Types.ObjectId;

  status: ProjectStatus;
  archivedAt?: Date | null;
  archivedBy?: mongoose.Types.ObjectId | null;

  hasBaseReadings: boolean;
  lastSurveyDate?: Date | null;
  surveyCount: number;

  isDeleted: boolean;
  deletedAt?: Date | null;

  createdAt: Date;
  updatedAt: Date;
}
