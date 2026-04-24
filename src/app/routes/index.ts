import { Router } from "express";
import { userRoutes } from "../modules/user/user.route";
import { authRouter } from "../modules/auth/auth.router";
import { otpRoutes } from "../modules/otp/otp.route";
import { companyRoutes } from "../modules/company/company.route";
import { projectRouter } from "../modules/project/project.route";
import { sectionRoutes } from "../modules/sections/section.route";
import { surveyRoutes } from "../modules/surveyReading/survey.route";
import { targetRoutes } from "../modules/target/target.route";
import { reportRoutes } from "../modules/reports/report.route";
import { eventRoutes } from "../modules/event/event.route";

export const routers = Router();

const moduleRoutes = [
  {
    path: "/user",
    route: userRoutes,
  },
  {
    path: "/auth",
    route: authRouter,
  },
  {
    path: "/otp",
    route: otpRoutes,
  },
  {
    path: "/company",
    route: companyRoutes,
  },
  {
    path: "/project",
    route: projectRouter,
  },
  {
    path: "/section",
    route: sectionRoutes,
  },
  {
    path: "/targets",
    route: targetRoutes,
  },
  {
    path: "/surveys",
    route: surveyRoutes,
  },
  {
    path: "/report",
    route: reportRoutes,
  },
  {
    path: "/events",
    route: eventRoutes,
  },
];

moduleRoutes.forEach((r) => {
  routers.use(r.path, r.route);
});
