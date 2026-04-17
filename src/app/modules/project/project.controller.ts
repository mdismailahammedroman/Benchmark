import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";  // ✅ wrapped in catchAsync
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

export const projectControllers = {
  createProject,
};

  // listProjects,
  // getProject,
  // updateProject,
  // updateAdditionalInfo,
  // deleteProject,
  // archiveProject,
  // reinstateProject,
  // uploadDrawings,
  // deleteDrawing,
  // getProjectSummary,
