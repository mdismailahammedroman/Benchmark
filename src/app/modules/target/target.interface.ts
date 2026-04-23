// modules/target/target.interface.ts
import mongoose from "mongoose";

export interface ITarget {
  _id: mongoose.Types.ObjectId;
  name: string;
  project: mongoose.Types.ObjectId;
  section: mongoose.Types.ObjectId;
  company: mongoose.Types.ObjectId;
  order: number;
  baseEasting?: number | null;
  baseNorthing?: number | null;
  baseLevel?: number | null;
  hasBaseReading: boolean;
  firstSurveyedDate?: Date | null;
  lastSurveyedDate?: Date | null;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateTargetInput {
  name: string;
  section: string;
}

export interface IUpdateTargetInput {
  name?: string;
  section?: string;
}

export interface ISetBaseReadingInput {
  easting: number;
  northing: number;
  level: number;
}
