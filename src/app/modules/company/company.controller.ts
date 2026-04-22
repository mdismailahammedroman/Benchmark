import type { Request, Response } from "express";
import { companyServices } from "./company.service";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { StatusCodes } from "http-status-codes";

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

// ── selectCompany ────────────────────────────────────────────────────
const selectCompany = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const companyId = req.params.id as string;

  const result = await companyServices.selectCompany(userId, companyId);

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Company switched successfully",
    data: result,
  });
});
// getSelectedCompany────────────────────────────────────────────────────
const getSelectedCompany=catchAsync(async(req: Request, res: Response)=>{
    
    const userId = (req.user as { userId: string }).userId;
  const result = await companyServices.getSelectedCompany(userId);


    sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Company fetched successfully",
    data: result,
  });
})

const getAllCompanies = catchAsync(async (_req: Request, res: Response) => {
  const result = await companyServices.getAllCompanies();

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Companies fetched successfully",
    data: result,
  });
});

const getSingleCompany = catchAsync(async (req: Request, res: Response) => {
  const result = await companyServices.getSingleCompany(
    req.params.id as string,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Company fetched successfully",
    data: result,
  });
});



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

const toggleCompanyStatus = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;

  const result = await companyServices.toggleCompanyStatus(req.params.id as string, userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: `Company ${result.isActive ? "activated" : "deactivated"} successfully`,
    data: result,
  });
}); 
const removeCompanyFromUser = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;

  const result = await companyServices.removeCompanyFromUser(req.params.id as string, userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: `Company remove from this user successfully`,
    data: result,
  });
}); 

const deleteCompanyPermanently = catchAsync(
  async (req: Request, res: Response) => {
    const result = await companyServices.deleteCompanyPermanently(
      req.params.id as string,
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
  getAllCompanies,
  getSingleCompany,
  selectCompany,
  getSelectedCompany,
removeCompanyFromUser,
  updateCompany,
  toggleCompanyStatus,
  deleteCompanyPermanently,
};
