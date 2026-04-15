/* eslint-disable @typescript-eslint/no-explicit-any */
import { Company } from "./company.model";
import { AppError } from "../../helpers/AppError";
import { StatusCodes } from "http-status-codes";
import type { ICompany } from "./company.interface";

// CREATE
const createCompany = async (payload: Partial<ICompany>) => {
  const exist = await Company.findOne({
    companyEmail: payload.companyEmail,
  });

  if (exist) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Company already exists");
  }

  const result = await Company.create(payload);
  return result;
};

// GET ALL
const getAllCompanies = async () => {
  return await Company.find().sort({ createdAt: -1 });
};

// GET SINGLE
const getSingleCompany = async (id: string) => {
  const company = await Company.findById(id);

  if (!company) {
    throw new AppError(StatusCodes.NOT_FOUND, "Company not found");
  }

  return company;
};

// UPDATE
const updateCompany = async (id: string, payload: any) => {
  const company = await Company.findByIdAndUpdate(id, payload, {
    new: true,
  });

  if (!company) {
    throw new AppError(StatusCodes.NOT_FOUND, "Company not found");
  }

  return company;
};

// DELETE
const deleteCompany = async (id: string) => {
  const company = await Company.findByIdAndDelete(id);

  if (!company) {
    throw new AppError(StatusCodes.NOT_FOUND, "Company not found");
  }

  return null;
};

export const companyServices = {
  createCompany,
  getAllCompanies,
  getSingleCompany,
  updateCompany,
  deleteCompany,
};
