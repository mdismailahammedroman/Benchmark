// modules/report/report.validation.ts
import { z } from "zod";
import { ReportType } from "./report.interface";

export const createReportValidation = z.object({
  projectId: z.string().min(1, "Project ID is required"),
  reportType: z.enum(ReportType).optional(),
  title: z.string().max(500).optional(),
  description: z.string().max(2000).optional(),
  priceGBP: z.number().positive().optional(),
  filters: z.object({
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    sections: z.array(z.string()).optional(),
    targets: z.array(z.string()).optional(),
    includeCharts: z.boolean().optional(),
    includeRawData: z.boolean().optional(),
  }).optional(),
});

export const updateReportValidation = z.object({
  status: z.enum(["pending", "processing", "completed", "failed", "expired"]).optional(),
  pdfUrl: z.string().url().optional(),
  pdfFileName: z.string().optional(),
  pdfSizeBytes: z.number().positive().optional(),
  failureReason: z.string().optional(),
  isPaid: z.boolean().optional(),
  transactionId: z.string().optional(),
  invoiceUrl: z.string().url().optional(),
  jobId: z.string().optional(),
});

export const reportQueryValidation = z.object({
  page: z.string().regex(/^\d+$/).optional().default("1"),
  limit: z.string().regex(/^\d+$/).optional().default("10"),
  status: z.enum(["pending", "processing", "completed", "failed", "expired"]).optional(),
  isPaid: z.enum(["true", "false"]).optional(),
  fromDate: z.string().datetime().optional(),
  toDate: z.string().datetime().optional(),
});