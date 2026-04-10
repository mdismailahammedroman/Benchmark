import type { NextFunction, Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.ts";
import { userCreateValidation } from "./user.validate.ts";
import { UserService } from "./user.service.ts";
import { sendResponse } from "../../utils/sendResponse.ts";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../../helpers/AppError.ts";


// Register User
const registerUser = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const validatedData = userCreateValidation.parse(req.body);

    const result = await UserService.registerUser(validatedData);

    sendResponse(res, {
      success: true,
      statusCode: StatusCodes.CREATED,
      message: "User Registered Successfully",
      data: result,
    });
  },
);

const getMySelf = catchAsync(async (req, res) => {
const userId = req.user?.userId;

if (!userId) {
  throw new AppError(401, "Unauthorized");
}

  const result = await UserService.getMyProfile(userId);

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "User profile retrieved successfully",
    data: result,
  });
});

export const userController = {
  registerUser,
  getMySelf,

};
