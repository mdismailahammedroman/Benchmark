import express from "express";
import { userController } from "./user.controller.ts";



export const router = express.Router();

router.post("/register", userController.registerUser);
router.get("/getmyself", userController.getMySelf);


export const userRoutes = router;
