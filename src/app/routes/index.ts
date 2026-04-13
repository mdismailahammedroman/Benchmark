import { Router } from "express";
import { userRoutes } from "../models/user/user.route.ts";
import { authRouter } from "../models/auth/auth.router.ts";
import { otpRoutes } from "../models/otp/otp.route.ts";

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
];

moduleRoutes.forEach((r) => {
  routers.use(r.path, r.route);
});
