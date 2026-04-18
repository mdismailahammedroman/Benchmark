import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync"; // ✅ wrapped in catchAsync
import { StatusCodes } from "http-status-codes";
import { projectServices } from "./project.service";
import { sendResponse } from "../../utils/sendResponse";

// ── createProject ─────────────────────────────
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

// ── myProject ─────────────────────────────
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
// ── listProjects ─────────────────────────────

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

// ── Get ──────────────────────────────
const getProject = catchAsync(async (req: Request, res: Response) => {
  const result = await projectServices.getProject(req.params.id as string);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project fetched",
    data: result,
  });
});

// ── Update Project ────────────────────────────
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

// ── Additional Info ───────────────────
const updateAdditionalInfo = catchAsync(async (req: Request, res: Response) => {
  const result = await projectServices.updateAdditionalInfo(
    req.params.id as string,
    req.body.additionalInfo,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Additional info updated",
    data: result,
  });
});
// ── Delete Project (soft) ─────────────────────
const deleteProject = catchAsync(async (req: Request, res: Response) => {
  const result = await projectServices.deleteProject(req.params.id as string);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project deleted successfully",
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

  // archiveProject,
  // reinstateProject,
  // uploadDrawings,
  // deleteDrawing,
};

// getProjectSummary, after Finished project then implement this
