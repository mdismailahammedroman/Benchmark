import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { targetServices } from "./target.service";
import { sendResponse } from "../../utils/sendResponse";
import { StatusCodes } from "http-status-codes";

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
// ── get target by id ─────────────────────
const getTargetById = catchAsync(
  async (req: Request, res: Response) => {
    const userId = (req.user as { userId: string }).userId;
    const targetId = req.params.id as string;

    const result = await targetServices.getTargetById(
      userId,
      targetId
    );

    sendResponse(res, {
      success: true,
      statusCode: StatusCodes.OK,
      message: "Target fetched successfully",
      data: result,
    });
  }
);

// ── update target  ─────────────────────
const updateTarget = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const targetId = req.params.id as string;

  const result = await targetServices.updateTarget(userId, targetId, req.body);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: " Update target successfully",
    data: result,
  });
});
export const targetController = {
  createTarget,
  targetList,
  getTargetById,
  updateTarget,
};
