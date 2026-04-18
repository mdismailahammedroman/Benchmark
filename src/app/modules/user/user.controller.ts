/* eslint-disable @typescript-eslint/no-explicit-any */
import type {  Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.ts";
import { UserService } from "./user.service.ts";
import { sendResponse } from "../../utils/sendResponse.ts";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../../helpers/AppError.ts";
import type { IUpdateUser } from "./user.interface.ts";

// Register User
const registerUser = catchAsync(
  async (req: Request, res: Response, ) => {


    const result = await UserService.registerUser(req.body);

    sendResponse(res, {
      success: true,
      statusCode: StatusCodes.CREATED,
      message: "User Registered Successfully",
      data: result,
    });
  },
);

const getMySelf = catchAsync(async (req, res) => {
  const user = req.user as any;
  const userId = user.userId;
  if (!userId) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "You are not Authorized");
  }

  const result = await UserService.getMyProfile(userId);

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "User profile retrieved successfully",
    data: result,
  });
});

const updateUser = catchAsync(
  async (req: Request, res: Response, ) => {
    const user = req.user as any;
    const userId = user.userId;

    // Directly pass req.body to service; service will pick allowed fields
    const result = await UserService.updateMyProfile(
      userId,
      req.body as Partial<IUpdateUser>,
    );

    sendResponse(res, {
      success: true,
      statusCode: StatusCodes.OK,
      message: "User updated successfully",
      data: result,
    });
  },
);
const getAllUsersController = catchAsync(
  async (req: Request, res: Response, ) => {
    const user = req.user as any; // JWT থেকে আসা
    const adminId = user.userId;

    const { users, meta } = await UserService.getAllUsers(adminId, req.query);

    sendResponse(res, {
      success: true,
      statusCode: StatusCodes.OK,
      message: "Users retrieved successfully",
      data: users,
      meta,
    });
  },
);
const getUserByAdminController = catchAsync(
  async (req: Request, res: Response, ) => {
    const adminId = (req.user as any).userId;
    const userId = req.params.id as string;

    const user = await UserService.getUserByAdmin(adminId, userId);

    sendResponse(res, {
      success: true,
      statusCode: StatusCodes.OK,
      message: "User profile retrieved successfully",
      data: user,
    });
  },
);

const updateUserByAdminController = catchAsync(
  async (req: Request, res: Response, ) => {
    const adminId = (req.user as any).userId;
    const userId = req.params.id as string;

    const updatedUser = await UserService.updateUserByAdmin(
      adminId,
      userId,
      req.body,
    );

    sendResponse(res, {
      success: true,
      statusCode: StatusCodes.OK,
      message: "User updated successfully",
      data: updatedUser,
    });
  },
);

const updateUserRoleController = catchAsync(
  async (req: Request, res: Response) => {
    const adminId = (req.user as any).userId;
    const userId = req.params.id as string;
    const { role } = req.body; // নতুন role

 const result = await UserService.updateUserRoleByAdmin(
    adminId,
    userId,
    role,
  );

  if (!result.updated) {
    return sendResponse(res, {
      success: true,
      statusCode: StatusCodes.OK,
      message: "User already has this role",
      data: null,
    });
  }

  return sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "User role updated successfully",
    data: result.user,
  });
});


const deleteUserController = catchAsync(async (req, res) => {
  const requesterId = (req.user as any).userId; // JWT থেকে আসা
  const userId = req.params.id as string; // route parameter

  const result = await UserService.deleteUser(requesterId, userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: result.message,
  });
});
export const userController = {
  registerUser,
  getMySelf,
  updateUser,
  getAllUsersController,
  getUserByAdminController,
  updateUserByAdminController,
  updateUserRoleController,
  deleteUserController,
};
