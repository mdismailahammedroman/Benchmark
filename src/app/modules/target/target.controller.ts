// modules/target/target.controller.ts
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
        return reject(
          new AppError(StatusCodes.BAD_REQUEST, "Only .csv files are allowed"),
        );
      }
      fileFound = true;
      file.on("data", (chunk: Buffer) => chunks.push(chunk));
      file.on("close", () => {
        const content = Buffer.concat(chunks).toString("utf-8");
        if (!content.trim()) {
          return reject(
            new AppError(StatusCodes.BAD_REQUEST, "CSV file is empty"),
          );
        }
        resolve(content);
      });
    });

    bb.on("close", () => {
      if (!fileFound)
        reject(new AppError(StatusCodes.BAD_REQUEST, "No CSV file provided"));
    });

    bb.on("error", reject);
    req.pipe(bb);
  });

const createTarget = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const { name, section } = req.body;

  // Validation
  if (!name || !section) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "Name and sectionId are required",
    );
  }

  const result = await targetServices.createTarget(userId, { name, section });

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message: "Target created successfully",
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

const getTargetsBySection = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await targetServices.getTargetsBySection(
    userId,
    req.params.sectionId as string,
  );
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Targets fetched successfully",
    data: result,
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
    message: "Target updated successfully",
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

const setBaseReading = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const targetId = req.params.id as string;
  const result = await targetServices.setBaseReading(
    userId,
    targetId,
    req.body,
  );
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Base reading set successfully",
    data: result,
  });
});

const uploadBaseReadingsCSV = catchAsync(
  async (req: Request, res: Response) => {
    const userId = (req.user as { userId: string }).userId;
    const projectId = req.params.projectId as string;
    const csvContent = await extractCSV(req);
    const result = await targetServices.uploadBaseReadingsCSV(
      userId,
      projectId,
      csvContent,
    );
    sendResponse(res, {
      success: true,
      statusCode: StatusCodes.OK,
      message: "Base readings uploaded successfully",
      data: result,
    });
  },
);

const getBaseReadingsTemplate = catchAsync(
  async (req: Request, res: Response) => {
    const userId = (req.user as { userId: string }).userId;
    const result = await targetServices.getBaseReadingsTemplate(userId);
    sendResponse(res, {
      success: true,
      statusCode: StatusCodes.OK,
      message: "Base readings template fetched successfully",
      data: result,
    });
  },
);

const bulkCreateTargets = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const { sectionId, targets } = req.body;
  const result = await targetServices.bulkCreateTargets(
    userId,
    sectionId,
    targets,
  );
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message: "Bulk targets created successfully",
    data: result,
  });
});

export const targetController = {
  createTarget,
  targetList,
  getTargetsBySection,
  getTargetById,
  updateTarget,
  deleteTarget,
  setBaseReading,
  uploadBaseReadingsCSV,
  getBaseReadingsTemplate,
  bulkCreateTargets,
};
