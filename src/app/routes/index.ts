import { Router } from "express";
import { userRoutes } from "../models/user/user.route.ts";
import { authRouter } from "../models/auth/auth.router.ts";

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
];

moduleRoutes.forEach((r) => {
  routers.use(r.path, r.route);
});
