import { Router } from "express";
import { companyController } from "./company.controller";
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";
import { createCompanyValidation, updateCompanySchema } from "./company.validation";
import { zodValidateRequest } from "../../middleware/validateRequest";

const router = Router();

// ── Create a new company (auto-selects it as active) ─────────────────────
router.post(
  "/",
  checkAuth(...Object.values(userRole)),
  zodValidateRequest(createCompanyValidation),
  companyController.createCompany,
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
// ── select -company ────────────────────────────────────────────────────────────
router.patch(
  "/select-company/:id",
  checkAuth(...Object.values(userRole)),
  companyController.selectCompany,
);

// ──  (deactivate active) company ────────────────────────────────────────────
router.patch("/:id/toggle-status", checkAuth(userRole.ADMIN), companyController.toggleCompanyStatus);
// ──  removeCompanyFromUser  ────────────────────────────────────────────
router.patch("/:id/remove-from-user", checkAuth(userRole.ADMIN), companyController.removeCompanyFromUser);

// ── Delete (deactivate) company ────────────────────────────────────────────
router.delete(
  "/:id",
  checkAuth(userRole.ADMIN),
  companyController.deleteCompanyPermanently,
);

export const companyRoutes = router;