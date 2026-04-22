// modules/sections/section.interface.ts
import type mongoose from "mongoose";

export interface ISection {
  name: string;
  project: mongoose.Types.ObjectId;
  company: mongoose.Types.ObjectId;
  order: number;
  isDeleted?: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}