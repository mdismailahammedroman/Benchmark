import  express  from 'express';
import { authController } from './auth.controller.ts';



export const router = express.Router();

router.post("/login", authController.credentialLogin)
router.post("/logout", authController.logout)

export const authRouter=router