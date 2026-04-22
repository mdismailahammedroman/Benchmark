// modules/report/report.interface.ts
import { Types, Document } from "mongoose";

// ============= Enums =============
export enum ReportStatus {
  PENDING = "pending",      // Payment pending
  PROCESSING = "processing", // Generating PDF
  COMPLETED = "completed",   // Ready to download
  FAILED = "failed",         // Generation failed
  EXPIRED = "expired",       // Link expired
}

export enum ReportType {
  PROJECT_SUMMARY = "project_summary",
  SECTION_DETAILS = "section_details",
  FULL_DATASET = "full_dataset",
  CUSTOM = "custom",
}

export enum PaymentStatus {
  PENDING = "pending",
  PAID = "paid",
  FAILED = "failed",
  REFUNDED = "refunded",
}

// ============= Interfaces =============
export interface IReportFilter {
  startDate?: Date;
  endDate?: Date;
  sections?: Types.ObjectId[];
  targets?: Types.ObjectId[];
  includeCharts?: boolean;
  includeRawData?: boolean;
}

export interface IReportMetadata {
  totalSections: number;
  totalTargets: number;
  totalReadings: number;
  warningCount: number;
  alertCount: number;
  generatedAt: Date;
  reportDuration?: number;
}

export interface IReport extends Document {
  _id: Types.ObjectId;
  
  // Basic Info
  reportNumber: string;        // e.g., "RPT-2024-001"
  title: string;
  description?: string;
  
  // Relations
  project: Types.ObjectId;
  company: Types.ObjectId;
  requestedBy: Types.ObjectId;   // User who requested/generated
  
  // Report Content
  reportType: ReportType;
  filters: IReportFilter;
  fromDate?: Date;
  toDate?: Date;
  includedTargets: Types.ObjectId[];
  
  // File Info
  pdfUrl?: string;               // Path to PDF file
  pdfFileName?: string;          // e.g., "report_5_Wilton_Crescent_2024-03-19.pdf"
  pdfSizeBytes?: number;         // Size in bytes
  
  // Status
  status: ReportStatus;
  failureReason?: string | null;
  
  // Payment Info
  isPaid: boolean;
  payment?: Types.ObjectId | null;  // Reference to Payment collection
  priceGBP: number;
  paymentStatus?: PaymentStatus;     // Optional, can derive from payment
  
  // Payment Gateway
  transactionId?: string;        // Payment gateway transaction ID
  invoiceUrl?: string;           // Link to invoice PDF
  
  // Background Job
  jobId?: string | null;         // Queue job ID for async processing
  
  // Tracking
  downloadCount: number;
  lastDownloadedAt?: Date | null;
  expiresAt: Date;               // Auto-expiry date (e.g., 30 days)
  completedAt?: Date | null;     // When report generation completed
  
  // Sharing
  shareToken?: string | null;     // For public/shared access
  shareTokenExpires?: Date | null;
  
  // Metadata
  metadata?: IReportMetadata;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
  
  // Soft Delete
  isDeleted: boolean;
  deletedAt?: Date;
}

// ============= DTOs =============
export interface ICreateReportInput {
  projectId: string;
  type?: ReportType;
  filters?: IReportFilter;
  fromDate?: Date;
  toDate?: Date;
  includedTargets?: string[];
  title?: string;
  description?: string;
}

export interface IUpdateReportInput {
  status?: ReportStatus;
  failureReason?: string | null;
  pdfUrl?: string;
  pdfFileName?: string;
  pdfSizeBytes?: number;
  jobId?: string;
  completedAt?: Date;
  downloadCount?: number;
  lastDownloadedAt?: Date;
  shareToken?: string;
  shareTokenExpires?: Date;
  isPaid?: boolean;
  payment?: Types.ObjectId;
  transactionId?: string;
  invoiceUrl?: string;
  metadata?: Partial<IReportMetadata>;
}

// For list response
export interface IReportListItem {
  _id: Types.ObjectId;
  reportNumber: string;
  title: string;
  project: { _id: Types.ObjectId; name: string };
  status: ReportStatus;
  isPaid: boolean;
  priceGBP: number;
  downloadCount: number;
  createdAt: Date;
  expiresAt: Date;
}