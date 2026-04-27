import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { StatusCodes } from "http-status-codes";
import { projectServices } from "./project.service";
import { sendResponse } from "../../utils/sendResponse";

// ── Create Project ────────────────────────────────────────────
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

// ── Get My Projects ───────────────────────────────────────────
const myProject = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;

  const result = await projectServices.myProject(userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Projects fetched successfully",
    data: result,
  });
});

// ── List Projects ─────────────────────────────────────────────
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

// ── Get Project by ID ─────────────────────────────────────────
const getProject = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const userRole = (req.user as { role: string }).role;

  const result = await projectServices.getProject(
    req.params.id as string,
    userId,
    userRole,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project fetched successfully",
    data: result,
  });
});

// ── Update Project ────────────────────────────────────────────
const updateProject = catchAsync(async (req: Request, res: Response) => {
  const result = await projectServices.updateProject(
    req.params.id as string,
    req.body,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project updated successfully",
    data: result,
  });
});

// ── Update Additional Info ────────────────────────────────────
const updateAdditionalInfo = catchAsync(async (req: Request, res: Response) => {
  const result = await projectServices.updateAdditionalInfo(
    req.params.id as string,
    req.body.additionalInfo,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Additional info updated successfully",
    data: result,
  });
});
// ── Get Additional Info ───────────────────────────────────────
const getAdditionalInfo = catchAsync(async (req: Request, res: Response) => {
  const result = await projectServices.getAdditionalInfo(req.params.id as string);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Additional info fetched successfully",
    data: result,
  });
});
// ── Delete Project ────────────────────────────────────────────
const deleteProject = catchAsync(async (req: Request, res: Response) => {
  const result = await projectServices.deleteProject(req.params.id as string);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project deleted successfully",
    data: result,
  });
});

// ── Get Project Overview ──────────────────────────────────────
const getProjectOverview = catchAsync(async (req: Request, res: Response) => {
  const result = await projectServices.getProjectOverview(
    req.params.id as string,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project overview fetched successfully",
    data: result,
  });
});

// ── Get Project Summary ───────────────────────────────────────
const getProjectSummary = catchAsync(async (req: Request, res: Response) => {
  const result = await projectServices.getProjectSummary(
    req.params.id as string,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project summary fetched successfully",
    data: result,
  });
});

// ── Archive Project ───────────────────────────────────────────
const archiveProject = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;

  const result = await projectServices.archiveProject(
    req.params.id as string,
    userId,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project archived successfully",
    data: result,
  });
});

// ── Reinstate Project ─────────────────────────────────────────
const reinstateProject = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;

  const result = await projectServices.reinstateProject(
    req.params.id as string,
    userId,
  );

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
  getAdditionalInfo,
  deleteProject,
  getProjectOverview,
  getProjectSummary,
  archiveProject,
  reinstateProject,
};