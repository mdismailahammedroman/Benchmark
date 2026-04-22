/* eslint-disable @typescript-eslint/no-explicit-any */
// modules/report/report.model.ts
import { Schema, model, } from "mongoose";
import { ReportStatus, ReportType, type IReport, type IReportFilter, type IReportMetadata } from "./report.interface";
import type { NextFunction } from "express";

const reportFilterSchema = new Schema<IReportFilter>(
  {
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    sections: [{ type: Schema.Types.ObjectId, ref: "Section", default: [] }],
    targets: [{ type: Schema.Types.ObjectId, ref: "Target", default: [] }],
    includeCharts: { type: Boolean, default: true },
    includeRawData: { type: Boolean, default: false },
  },
  { _id: false }
);

const reportMetadataSchema = new Schema<IReportMetadata>(
  {
    totalSections: { type: Number, default: 0 },
    totalTargets: { type: Number, default: 0 },
    totalReadings: { type: Number, default: 0 },
    warningCount: { type: Number, default: 0 },
    alertCount: { type: Number, default: 0 },
    generatedAt: { type: Date, default: Date.now },
    reportDuration: { type: Number, default: 0 },
  },
  { _id: false }
);

const reportSchema = new Schema<IReport>(
  {
    // Basic Info
    reportNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    // Relations
    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    company: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },
    requestedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Report Content
    reportType: {
      type: String,
      enum: Object.values(ReportType),
      default: ReportType.PROJECT_SUMMARY,
    },
    filters: {
      type: reportFilterSchema,
      default: () => ({}),
    },
    fromDate: { type: Date, default: null },
    toDate: { type: Date, default: null },
    includedTargets: {
      type: [{ type: Schema.Types.ObjectId, ref: "Target" }],
      default: [],
    },

    // File Info
    pdfUrl: { type: String, default: null },
    pdfFileName: { type: String, default: null },
    pdfSizeBytes: { type: Number, default: null },

    // Status
    status: {
      type: String,
      enum: Object.values(ReportStatus),
      default: ReportStatus.PENDING,
      index: true,
    },
    failureReason: { type: String, default: null },

    // Payment Info
    isPaid: {
      type: Boolean,
      default: false,
      index: true,
    },
    payment: {
      type: Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },
    priceGBP: {
      type: Number,
      required: true,
      default: 0,
    },
    transactionId: { type: String, default: null },
    invoiceUrl: { type: String, default: null },

    // Background Job
    jobId: { type: String, default: null },

    // Tracking
    downloadCount: {
      type: Number,
      default: 0,
    },
    lastDownloadedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    completedAt: { type: Date, default: null },

    // Sharing
    shareToken: { type: String, default: null, unique: true, sparse: true },
    shareTokenExpires: { type: Date, default: null },

    // Metadata
    metadata: { type: reportMetadataSchema, default: () => ({}) },

    // Soft Delete
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

// ============= Indexes =============
reportSchema.index({ project: 1, createdAt: -1 });
reportSchema.index({ company: 1, status: 1, isPaid: 1 });
reportSchema.index({ requestedBy: 1, createdAt: -1 });
reportSchema.index({ shareToken: 1 }, { unique: true, sparse: true });
reportSchema.index({ reportNumber: 1 }, { unique: true });
reportSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// ============= Pre Hooks =============
// ✅ FIXED: Added missing 'next' parameter
reportSchema.pre(/^find/, function (this: any, next: NextFunction) {
  this.where({ isDeleted: false });
  next();
});

// ✅ FIXED: Auto-generate report number
reportSchema.pre("save", async function() {
  if (this.isNew && !this.reportNumber) {
    const year = new Date().getFullYear();
    const Model = this.constructor as any;
    const count = await Model.countDocuments({
      createdAt: {
        $gte: new Date(year, 0, 1),
        $lt: new Date(year + 1, 0, 1),
      },
    });
    this.reportNumber = `RPT-${year}-${(count + 1).toString().padStart(4, "0")}`;
  }
});

// ============= Virtuals =============
// ✅ FIXED: Type assertion for 'this'
reportSchema.virtual("isExpired").get(function (this: IReport) {
  return this.expiresAt && new Date() > this.expiresAt;
});

reportSchema.virtual("formattedPrice").get(function (this: IReport) {
  return `£${this.priceGBP.toFixed(2)}`;
});

// ============= Methods =============
reportSchema.methods.incrementDownload = async function (this: IReport) {
  this.downloadCount += 1;
  this.lastDownloadedAt = new Date();
  return this.save();
};

reportSchema.methods.markAsCompleted = async function (
  this: IReport,
  pdfUrl: string,
  pdfFileName: string,
  pdfSizeBytes: number
) {
  this.status = ReportStatus.COMPLETED;
  this.pdfUrl = pdfUrl;
  this.pdfFileName = pdfFileName;
  this.pdfSizeBytes = pdfSizeBytes;
  this.completedAt = new Date();
  return this.save();
};

reportSchema.methods.markAsFailed = async function (this: IReport, reason: string) {
  this.status = ReportStatus.FAILED;
  this.failureReason = reason;
  return this.save();
};

export const Report = model<IReport>("Report", reportSchema);