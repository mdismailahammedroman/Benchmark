import { Router } from "express";
import { companyController } from "./company.controller";
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";
import { createCompanyValidation, updateCompanySchema } from "./company.validation";
import { zodValidateRequest } from "../../middleware/validateRequest";
import { z } from "zod";

const router = Router();

// ── Create a new company (auto-selects it as active) ─────────────────────
router.post(
  "/",
  checkAuth(...Object.values(userRole)),
  zodValidateRequest(createCompanyValidation),
  companyController.createCompany,
);

// ── Select an existing company as active ──────────────────────────────────
router.post(
  "/select",
  checkAuth(...Object.values(userRole)),
  zodValidateRequest(z.object({
    companyId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid company ID"),
  })),
  companyController.selectCompany,
);

// ── List all companies (to show in dropdown) ──────────────────────────────
router.get(
  "/",
  checkAuth(...Object.values(userRole)),
  companyController.getAllCompanies,
);

// ── Get single company ─────────────────────────────────────────────────────
router.get(
  "/:id",
  checkAuth(...Object.values(userRole)),
  companyController.getSingleCompany,
);

// ── Update company ────────────────────────────────────────────────────────
router.patch(
  "/:id",
  checkAuth(...Object.values(userRole)),
  zodValidateRequest(updateCompanySchema),
  companyController.updateCompany,
);

// ──  (deactivate active) company ────────────────────────────────────────────
router.patch(
  "/:id",
  checkAuth(userRole.ADMIN),
  companyController.toggleCompanyStatus,
);

// ── Delete (deactivate) company ────────────────────────────────────────────
router.delete(
  "/:id",
  checkAuth(userRole.ADMIN),
  companyController.deleteCompanyPermanently,
);

export const companyRoutes = router;