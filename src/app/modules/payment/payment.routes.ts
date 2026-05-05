// modules/payment/payment.routes.ts
import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";
import { paymentController } from "./payment.controller";

const router = Router();

// ── Create Payment Intent ─────────────────────────────────
router.post(
  "/create-intent",
  checkAuth(userRole.USER, userRole.ADMIN),
  paymentController.createPaymentIntent
);

// ── Payment Status ─────────────────────────────────
router.get(
  "/status/:paymentId",
  checkAuth(userRole.USER, userRole.ADMIN),
  paymentController.getPaymentStatus
);

// ── Payment History ─────────────────────────────────
router.get(
  "/history",
  checkAuth(userRole.USER, userRole.ADMIN),
  paymentController.getPaymentHistory
);

// ── Download Invoice ─────────────────────────────────
router.get(
  "/invoice/:paymentId",
  checkAuth(userRole.USER, userRole.ADMIN),
  paymentController.downloadInvoice
);

export const paymentRoutes = router;