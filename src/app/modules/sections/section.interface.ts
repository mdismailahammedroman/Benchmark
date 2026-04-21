import type mongoose from "mongoose";

export interface ISection {
  name: string;
  project: mongoose.Types.ObjectId;
  company: mongoose.Types.ObjectId;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}