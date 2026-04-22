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
  checkAuth(...Object.values(userRole)), // Ensure user roles are checked
  zodValidateRequest(createCompanyValidation), // Validate request body with zod
  companyController.createCompany, // Controller to handle the creation logic
);

// ── List all companies (to show in dropdown) ──────────────────────────────
router.get(
  "/",
  checkAuth(...Object.values(userRole)), // Ensure user roles are checked
  companyController.getAllCompanies, // Controller to handle listing of all companies
);

// ── Get single company ─────────────────────────────────────────────────────
router.get(
  "/:id",
  checkAuth(...Object.values(userRole)), // Ensure user roles are checked
  companyController.getSingleCompany, // Controller to handle fetching a single company by ID
);

// ── Update company ────────────────────────────────────────────────────────
router.patch(
  "/:id",
  checkAuth(...Object.values(userRole)), // Ensure user roles are checked
  zodValidateRequest(updateCompanySchema), // Validate update request with zod
  companyController.updateCompany, // Controller to handle company update
);

// ── Get selected company for the user ──────────────────────────────────────
router.patch(
  "/select-company",
  checkAuth(userRole.ADMIN), // Only ADMIN can get the selected company
  companyController.getSelectedCompany, // Controller to get the selected company for the user
);

// ── Select a company for the user ──────────────────────────────────────────
router.patch(
  "/select-company/:id",
  checkAuth(...Object.values(userRole)), // Ensure user roles are checked
  companyController.selectCompany, // Controller to select a company
);

// ── Deactivate or activate company ────────────────────────────────────────
router.patch(
  "/:id",
  checkAuth(userRole.ADMIN), // Only ADMIN can toggle the company status
  companyController.toggleCompanyStatus, // Controller to toggle the status of the company (active/inactive)
);

// ── Remove company from user ───────────────────────────────────────────────
router.patch(
  "/remove-company/:id", // Changed endpoint for clarity
  checkAuth(userRole.ADMIN), // Ensure admin role is checked
  companyController.removeCompanyFromUser, // Controller to remove company from user
);

// ── Delete (deactivate) company ────────────────────────────────────────────
router.delete(
  "/:id",
  checkAuth(userRole.ADMIN), // Only ADMIN can delete a company
  companyController.deleteCompanyPermanently, // Controller to handle company deletion
);

export const companyRoutes = router;