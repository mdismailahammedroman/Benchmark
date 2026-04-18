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
  const result = await targetServices.createTarget(userId, req.body);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message: "Target Created successfully",
    data: result,
  });
});

export const targetController = {
  createTarget,
  targetList
};
