// modules/project/project.controller.ts
import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { StatusCodes } from "http-status-codes";
import { projectServices } from "./project.service";
import { sendResponse } from "../../utils/sendResponse";

const createProject = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await projectServices.createProjectIntoDB(userId, req.body);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message: "Project created successfully",
    data: result,
  });
});

const myProject = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await projectServices.myProject(userId);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Projects fetched",
    data: result,
  });
});

const listProjects = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await projectServices.listProjects(userId, req.query);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Projects retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getProject = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const userRole = (req.user as { role: string }).role;
  const result = await projectServices.getProject(req.params.id as string, userId, userRole);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project fetched",
    data: result,
  });
});

const updateProject = catchAsync(async (req: Request, res: Response) => {
  const result = await projectServices.updateProject(req.params.id as string, req.body);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project updated successfully",
    data: result,
  });
});

const updateAdditionalInfo = catchAsync(async (req: Request, res: Response) => {
  const result = await projectServices.updateAdditionalInfo(req.params.id as string, req.body.additionalInfo);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Additional info updated",
    data: result,
  });
});

const deleteProject = catchAsync(async (req: Request, res: Response) => {
  const result = await projectServices.deleteProject(req.params.id as string);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project deleted successfully",
    data: result,
  });
});

const getProjectOverview = catchAsync(async (req: Request, res: Response) => {
  const result = await projectServices.getProjectOverview(req.params.id as string);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project overview fetched",
    data: result,
  });
});

const getProjectSummary = catchAsync(async (req: Request, res: Response) => {
  const result = await projectServices.getProjectSummary(req.params.id as string);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project summary fetched",
    data: result,
  });
});

const archiveProject = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await projectServices.archiveProject(req.params.id as string, userId);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project archived successfully",
    data: result,
  });
});

const reinstateProject = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await projectServices.reinstateProject(req.params.id as string, userId);
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project reinstated successfully",
    data: result,
  });
});

export const projectControllers = {
  createProject,
  myProject,
  listProjects,
  getProject,
  updateProject,
  updateAdditionalInfo,
  deleteProject,
  getProjectOverview,
  getProjectSummary,
  archiveProject,
  reinstateProject,
};