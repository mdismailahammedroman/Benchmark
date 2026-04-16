/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Request, Response } from "express";
import { companyServices } from "./company.service";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { StatusCodes } from "http-status-codes";

// CREATE
const createCompany = catchAsync(async (req: Request, res: Response) => {
  
    const user = req.user as any;
    const userId= user.userId
  const result = await companyServices.createCompany(req.body,userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message: "Company created successfully",
    data: result,
  });
});

// GET ALL
const getAllCompanies = catchAsync(async (_req: Request, res: Response) => {
  const result = await companyServices.getAllCompanies();

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Companies fetched successfully",
    data: result,
  });
});

// GET SINGLE
const getSingleCompany = catchAsync(async (req: Request, res: Response) => {
  const result = await companyServices.getSingleCompany(req.params.id as string);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Company fetched successfully",
    data: result,
  });
});

// UPDATE
const updateCompany = catchAsync(async (req: Request, res: Response) => {
  const result = await companyServices.updateCompany(
    req.params.id as string,
    req.body
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Company updated successfully",
    data: result,
  });
});

// DELETE
const deleteCompany = catchAsync(async (req: Request, res: Response) => {
  await companyServices.deleteCompany(req.params.id as string);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Company deleted successfully",
    data: null,
  });
});

export const companyController = {
  createCompany,
  getAllCompanies,
  getSingleCompany,
  updateCompany,
  deleteCompany,
};