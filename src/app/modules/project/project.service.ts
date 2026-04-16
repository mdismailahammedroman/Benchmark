import { Project } from "./project.model";
import { User } from "../user/user.model";
import { AppError } from "../../helpers/AppError";
import { StatusCodes } from "http-status-codes";
import { UserStatus } from "../user/user.interface";
import { ProjectStatus, type IProject } from "./project.interface";

const liveProject = async (userId: string, payload: Partial<IProject>) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "User not found");
  }

  if (!user.isVerified) {
    throw new AppError(StatusCodes.BAD_REQUEST, "User not verified");
  }

  if (user.status !== UserStatus.ACTIVE) {
    throw new AppError(StatusCodes.BAD_REQUEST, "User not active");
  }

  const project = await Project.create({
    clientId: user.company, // IMPORTANT
    projectName: payload.projectName,
    reference: payload.reference,
    frequency: payload.frequency,
    instrumentation: payload.instrumentation,
    warning: payload.warning,
    alert: payload.alert,
    sections: payload.sections || [],
    baselineData: payload.baselineData || [],
    projectStatus: ProjectStatus.PENDING,
  });
  await project.populate("clientId");
  return project;
};

export const projectServices = {
  liveProject,
};
