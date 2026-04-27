import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { StatusCodes } from "http-status-codes";
import { ReportService } from "./report.service";
import { pdfGenerator } from "./pdf-generator.service";

// ── Request Report Data ─────────────────────────────────────────────
const requestReport = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const projectId = req.params.projectId as string;

  console.log("Controller - userId:", userId);
  console.log("Controller - projectId:", projectId);

  const result = await ReportService.requestReport(userId, projectId);

  return sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Report data fetched successfully",
    data: result,
  });
});
// ─☺──☺──☺── listReport ─────────────────────────────────────────────
const listReport = catchAsync(async (_req: Request, res: Response) => {
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "",
    data: "",
  });
});
// ─☺──☺──☺── getReport ──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺─
const getReport = catchAsync(async (_req: Request, res: Response) => {
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "",
    data: "",
  });
});
// ─☺──☺──☺── downloadReport ──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺─
const downloadReport = catchAsync(async (_req: Request, res: Response) => {
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "",
    data: "",
  });
});
// ─☺──☺──☺── getReportStatus ──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺─
const getReportStatus = catchAsync(async (_req: Request, res: Response) => {
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "",
    data: "",
  });
});
// ─☺──☺──☺── generateShareLink ──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺─
const generateShareLink = catchAsync(async (_req: Request, res: Response) => {
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "",
    data: "",
  });
});
// ─☺──☺──☺── accessSharedReport  ──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺─
const accessSharedReport = catchAsync(async (_req: Request, res: Response) => {
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "",
    data: "",
  });
});
// ─☺──☺──☺── deleteReport ──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺─
const deleteReport = catchAsync(async (_req: Request, res: Response) => {
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "",
    data: "",
  });
});

const generatePDF = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const projectId = req.params.projectId as string;

  const reportData = await ReportService.requestReport(userId, projectId);
  const pdfBuffer = await pdfGenerator.generateFromData(reportData);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `inline; filename="report_${projectId}.pdf"`,
  );
  res.send(pdfBuffer);
});

const downloadPDF = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const projectId = req.params.projectId as string;

  const reportData = await ReportService.requestReport(userId, projectId);
  const pdfBuffer = await pdfGenerator.generateFromData(reportData);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="report_${projectId}.pdf"`,
  );
  res.send(pdfBuffer);
});

export const reportController = {
  requestReport,
  listReport,
  getReport,
  downloadReport,
  generatePDF,
  downloadPDF,
  getReportStatus,
  generateShareLink,
  accessSharedReport,
  deleteReport,
};
