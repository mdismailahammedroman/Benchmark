import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { ReportService } from "./report.service";

const getUserId = (req: Request) => (req.user as { userId: string }).userId;

const requestReport = catchAsync(async (req: Request, res: Response) => {
  const result = await ReportService.requestReport(
    getUserId(req),
    req.params.projectId as string,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Report data fetched successfully",
    data: result,
  });
});

const listReport = catchAsync(async (req: Request, res: Response) => {
  const result = await ReportService.listReport(getUserId(req), req.query);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Reports fetched successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getReport = catchAsync(async (req: Request, res: Response) => {
  const result = await ReportService.getReport(
    getUserId(req),
    req.params.reportId as string,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Report fetched successfully",
    data: result,
  });
});

const downloadReport = catchAsync(async (req: Request, res: Response) => {
  const result = await ReportService.downloadReport(
    getUserId(req),
    req.params.reportId as string,
  );

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${result.fileName}"`,
  );

  res.send(result.pdfBuffer);
});

const getReportStatus = catchAsync(async (req: Request, res: Response) => {
  const result = await ReportService.getReportStatus(
    getUserId(req),
    req.params.reportId as string,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Report status fetched successfully",
    data: result,
  });
});

const generateShareLink = catchAsync(async (req: Request, res: Response) => {
  const expiresInDays =
    typeof req.body?.expiresInDays === "number"
      ? req.body.expiresInDays
      : Number(req.body?.expiresInDays) || undefined;

  const result = await ReportService.generateShareLink(
    getUserId(req),
    req.params.reportId as string,
    expiresInDays,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Share link generated successfully",
    data: result,
  });
});

const accessSharedReport = catchAsync(async (req: Request, res: Response) => {
  const result = await ReportService.accessSharedReport(
    req.params.token as string,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Shared report fetched successfully",
    data: result,
  });
});

const deleteReport = catchAsync(async (req: Request, res: Response) => {
  await ReportService.deleteReport(getUserId(req), req.params.reportId as string);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Report deleted successfully",
  });
});

const generatePDF = catchAsync(async (req: Request, res: Response) => {
  const result = await ReportService.generateProjectPDF(
    getUserId(req),
    req.params.projectId as string,
  );

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `inline; filename="${result.fileName}"`,
  );

  res.send(result.pdfBuffer);
});

const downloadPDF = catchAsync(async (req: Request, res: Response) => {
  const result = await ReportService.downloadProjectPDF(
    getUserId(req),
    req.params.projectId as string,
  );

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${result.fileName}"`,
  );
  res.setHeader("X-Report-Id", result.report._id.toString());
  res.setHeader("X-Report-Number", result.report.reportNumber);

  res.send(result.pdfBuffer);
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
