import type { Request, Response } from "express";
import { companyServices } from "./company.service";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { StatusCodes } from "http-status-codes";

// ── Create Company ─────────────────────────────────────────────
const createCompany = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;

  const result = await companyServices.createCompany(req.body, userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message:
      "Company created successfully. It has been set as your active company.",
    data: result,
  });
});

// ── Get My Company ─────────────────────────────────────────────
const getMyCompany = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;

  const result = await companyServices.getMyCompany(userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "My company fetched successfully",
    data: result,
  });
});

// ── Select Company ─────────────────────────────────────────────
const selectCompany = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const companyId = req.params.id as string;

  const result = await companyServices.selectCompany(userId, companyId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Company switched successfully",
    data: result,
  });
});

// ── Get All Companies ──────────────────────────────────────────
const getAllCompanies = catchAsync(async (_req: Request, res: Response) => {
  const result = await companyServices.getAllCompanies();

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Companies fetched successfully",
    data: result,
  });
});

// ── Get Company by ID ──────────────────────────────────────────
const getSingleCompany = catchAsync(async (req: Request, res: Response) => {
  const result = await companyServices.getSingleCompany(req.params.id as string);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Company fetched successfully",
    data: result,
  });
});

// ── Update Company ─────────────────────────────────────────────
const updateCompany = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;

  const result = await companyServices.updateCompany(
    req.params.id as string,
    req.body,
    userId,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Company updated successfully",
    data: result,
  });
});

// ── Toggle Company Status ──────────────────────────────────────
const toggleCompanyStatus = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;

  const result = await companyServices.toggleCompanyStatus(
    req.params.id as string,
    userId,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: `Company ${
      result.isActive ? "activated" : "deactivated"
    } successfully`,
    data: result,
  });
});

// ── Remove Company From User ───────────────────────────────────
const removeCompanyFromUser = catchAsync(
  async (req: Request, res: Response) => {
    const userId = (req.user as { userId: string }).userId;

    const result = await companyServices.removeCompanyFromUser(
      userId,
      req.params.id as string,
    );

    sendResponse(res, {
      success: true,
      statusCode: StatusCodes.OK,
      message: "Company removed from this user successfully",
      data: result,
    });
  },
);

// ── Delete Company Permanently ─────────────────────────────────
const deleteCompanyPermanently = catchAsync(
  async (req: Request, res: Response) => {
    const userId = (req.user as { userId: string }).userId;
    const userRole = (req.user as { role: string }).role;

    const result = await companyServices.deleteCompanyPermanently(
      req.params.id as string,
      userId,
      userRole,
    );

    sendResponse(res, {
      success: true,
      statusCode: StatusCodes.OK,
      message: "Company permanently deleted successfully",
      data: result,
    });
  },
);

export const companyController = {
  createCompany,
  getMyCompany,
  getAllCompanies,
  getSingleCompany,
  selectCompany,
  removeCompanyFromUser,
  updateCompany,
  toggleCompanyStatus,
  deleteCompanyPermanently,
};