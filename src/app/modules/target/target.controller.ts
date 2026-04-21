import type { Request, Response } from "express";
import Busboy from "busboy";
import { catchAsync } from "../../utils/catchAsync";
import { targetServices } from "./target.service";
import { sendResponse } from "../../utils/sendResponse";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../../helpers/AppError";

export const extractCSV = (req: Request): Promise<string> =>
  new Promise((resolve, reject) => {
    const bb = Busboy({ headers: req.headers });
    const chunks: Buffer[] = [];
    let fileFound = false;

    bb.on("file", (_field, file, info) => {
      if (!info.filename.toLowerCase().endsWith(".csv")) {
        file.resume();
        return reject(new AppError(StatusCodes.BAD_REQUEST, "Only .csv files are allowed"));
      }
      fileFound = true;
      file.on("data", (chunk: Buffer) => chunks.push(chunk));
      file.on("close", () => {
        const content = Buffer.concat(chunks).toString("utf-8");
        if (!content.trim()) {
          return reject(new AppError(StatusCodes.BAD_REQUEST, "CSV file is empty"));
        }
        resolve(content);
      });
    });

    bb.on("close", () => {
      if (!fileFound) reject(new AppError(StatusCodes.BAD_REQUEST, "No CSV file provided"));
    });

    bb.on("error", reject);
    req.pipe(bb);
  });

const createTarget = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await targetServices.createTarget(userId, req.body);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message: "Target Created successfully",
    data: result,
  });
});

const targetList = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await targetServices.targetList(userId, req.query);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Target list fetched successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getTargetById = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const targetId = req.params.id as string;
  const result = await targetServices.getTargetById(userId, targetId);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Target fetched successfully",
    data: result,
  });
});

const updateTarget = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const targetId = req.params.id as string;
  const result = await targetServices.updateTarget(userId, targetId, req.body);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Update target successfully",
    data: result,
  });
});

const deleteTarget = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const targetId = req.params.id as string;
  await targetServices.deleteTarget(userId, targetId);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Target deleted successfully",
  });
});

// ── setBaseReading ─────────────────────
const setBaseReading = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const targetId = req.params.id as string;
  const result = await targetServices.setBaseReading(userId, targetId, req.body);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Base reading set successfully",
    data: result,
  });
});

// ── uploadBaseReadingsCSV ─────────────────────
const uploadBaseReadingsCSV = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const projectId = req.params.projectId as string;
  const csvContent = await extractCSV(req);
  const result = await targetServices.uploadBaseReadingsCSV(userId, projectId, csvContent);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Base readings uploaded successfully",
    data: result,
  });
});

// ── getBaseReadingsTemplate ─────────────────────
const getBaseReadingsTemplate = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await targetServices.getBaseReadingsTemplate(userId);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Base readings template fetched successfully",
    data: result,
  });
});



export const targetController = {
  createTarget,
  targetList,
  getTargetById,
  updateTarget,
  deleteTarget,
  setBaseReading,
  uploadBaseReadingsCSV,
  getBaseReadingsTemplate,
};
