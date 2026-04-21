import mongoose from "mongoose";
import type { IEvent } from "./event.interface";
import { Schema } from "mongoose";

const eventSchema = new Schema<IEvent>({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',  // Assuming you have a Project model
    required: true,
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',  // Assuming you have a Company model
    required: true,
  },
  eventDate: {
    type: Date,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  weather: {
    type: String,
    required: false,
  },
  surveyor: {
    type: String,
    required: false,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',  // Assuming you have a User model
    required: false,
  },
  isDeleted: {
    type: Boolean,
    default: false,
  },
}, { timestamps: true });

export const Event = mongoose.model<IEvent>('Event', eventSchema);