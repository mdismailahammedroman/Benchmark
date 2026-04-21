import type mongoose from "mongoose";

export interface IEvent {
  _id: mongoose.Types.ObjectId;
  project: mongoose.Types.ObjectId;
  company: mongoose.Types.ObjectId;
  eventDate: Date;
  description: string;
  weather?: string;
  surveyor?: string;
  createdBy?: mongoose.Types.ObjectId;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}