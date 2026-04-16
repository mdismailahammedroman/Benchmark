import { Router } from "express";
import { companyController } from "./company.controller";
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";
import { createCompanyValidation } from "./company.validation";
import { zodValidateRequest } from "../../middleware/validateRequest";

const router = Router();

router.post(
  "/",
  checkAuth(...Object.values(userRole)),
  zodValidateRequest(createCompanyValidation),
  companyController.createCompany,
);
router.get(
  "/",
  checkAuth(...Object.values(userRole)),
  companyController.getAllCompanies,
);
router.get(
  "/:id",
  checkAuth(...Object.values(userRole)),
  companyController.getSingleCompany,
);
router.patch(
  "/:id",
  checkAuth(userRole.ADMIN, userRole.USER),
  companyController.updateCompany,
);
router.delete(
  "/:id",
  checkAuth(userRole.ADMIN),
  companyController.deleteCompany,
);

export const companyRoutes = router;
