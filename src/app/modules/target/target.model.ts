import { model, Schema } from "mongoose";
import type { ITarget } from "./target.interface";

const targetSchema = new Schema<ITarget>(
  {
    name:           { type: String, required: [true, 'Target name is required'], trim: true, maxlength: 100 },
    project:        { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    section:        { type: Schema.Types.ObjectId, ref: 'Section', required: true },
    company:        { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    order:          { type: Number, default: 0 },
    baseEasting:    { type: Number, default: null },
    baseNorthing:   { type: Number, default: null },
    baseLevel:      { type: Number, default: null },
    hasBaseReading: { type: Boolean, default: false },
    isDeleted:      { type: Boolean, default: false },
    firstSurveyedDate: { type: Date, default: null },  // Add this line
    lastSurveyedDate: { type: Date, default: null },   // Add this line
  },
  { timestamps: true },
);

export const Target= model<ITarget>("Target", targetSchema)