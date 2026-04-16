/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Response, Request } from 'express';

import { StatusCodes } from "http-status-codes";
import { projectServices } from "./project.service";
import { sendResponse } from '../../utils/sendResponse';

const liveProject = async (req: Request, res: Response) => {
  const user = req.user as any;
  const userId=user.userId

  const result = await projectServices.liveProject(userId, req.body);

  sendResponse(res,{
    success: true,
    statusCode:StatusCodes.CREATED,
    message: "Project created successfully",
    data: result,
  });
};

export const projectControllers = {
  liveProject,
};