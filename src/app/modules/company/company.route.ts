import { Router } from "express";
import { companyController } from "./company.controller";
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";
import {
  createCompanyValidation,
  updateCompanySchema,
} from "./company.validation";
import { zodValidateRequest } from "../../middleware/validateRequest";

const router = Router();

// ── create company ─────────────────────────────────────────────
router.post(
  "/",
  checkAuth(...Object.values(userRole)),
  zodValidateRequest(createCompanyValidation),
  companyController.createCompany,
);

// ── get all company ─────────────────────────────────────────────

router.get(
  "/",
  checkAuth(...Object.values(userRole)),
  companyController.getAllCompanies,
);

// ✅ static route first
// ── get my company ─────────────────────────────────────────────

router.get(
  "/my-company",
  checkAuth(...Object.values(userRole)),
  companyController.getMyCompany,
);

// ── select company ─────────────────────────────────────────────

router.patch(
  "/select-company/:id",
  checkAuth(...Object.values(userRole)),
  companyController.selectCompany,
);

// ── update company Id ─────────────────────────────────────────────

router.patch(
  "/:id",
  checkAuth(...Object.values(userRole)),
  zodValidateRequest(updateCompanySchema),
  companyController.updateCompany,
);

// ──  toggle Company status ─────────────────────────────────────────────

router.patch(
  "/:id/toggle-status",
  checkAuth(userRole.ADMIN),
  companyController.toggleCompanyStatus,
);

// ── remove company forme user─────────────────────────────────────────────

router.patch(
  "/:id/remove-from-user",
  checkAuth(userRole.ADMIN),
  companyController.removeCompanyFromUser,
);

// ──delete company permanently─────────────────────────────────────────────

router.delete(
  "/:id",
  checkAuth(userRole.ADMIN),
  companyController.deleteCompanyPermanently,
);

// ── get company with id ─────────────────────────────────────────────

// ✅ dynamic route always last
router.get(
  "/:id",
  checkAuth(...Object.values(userRole)),
  companyController.getSingleCompany,
);

export const companyRoutes = router;
