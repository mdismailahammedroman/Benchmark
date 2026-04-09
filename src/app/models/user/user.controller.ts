import { NextFunction, Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { UserService } from "./user.service";
import { StatusCodes } from "http-status-codes";
import { sendResponse } from "../../utils/sendResponse";
import { userCreateValidation } from "./user.validate";
import { JwtPayload } from "jsonwebtoken";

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

const getMyProfile = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
  const userId = req.user?.id;
  
    const result = await UserService.getMyProfile(userId);
    sendResponse(res, {
      success: true,
      statusCode: StatusCodes.ACCEPTED,
      message: "User retrive successfully  ",
      data: result,
    });
  },
);
export const userController = {
  registerUser,
  getMyProfile,
};
