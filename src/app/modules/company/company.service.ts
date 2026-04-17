import mongoose from "mongoose";
import { StatusCodes } from "http-status-codes";
import { Company } from "./company.model";
import { User } from "../user/user.model";
import { AppError } from "../../helpers/AppError";
import type { ICompany } from "./company.interface";

// ── Create ────────────────────────────────────────────────────────────────
const createCompany = async (payload: Partial<ICompany>, userId: string) => {
  if (!payload.email) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Company email is required");
  }

  const email = payload.email.toLowerCase().trim();

  const exists = await Company.findOne({ email });
  if (exists) {
    throw new AppError(
      StatusCodes.CONFLICT,
      "Company with this email already exists",
    );
  }

  const company = await Company.create({
    ...payload,
    email,
    createdBy: userId,
  });

  // ✅ Auto-set as active company after creation
  await User.findByIdAndUpdate(userId, { activeCompany: company._id });

  return company;
};

// ── Get All ───────────────────────────────────────────────────────────────
const getAllCompanies = async () => {
  return Company.find({ isActive: true }).sort({ createdAt: -1 });
};

// ── Get Single ────────────────────────────────────────────────────────────
const getSingleCompany = async (id: string) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid company ID");
  }

  const company = await Company.findById(id);
  if (!company) {
    throw new AppError(StatusCodes.NOT_FOUND, "Company not found");
  }

  return company;
};

// ── Select Active Company ─────────────────────────────────────────────────
// Called after login when user picks which company to work under
const selectActiveCompany = async (userId: string, companyId: string) => {
  if (!mongoose.isValidObjectId(companyId)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid company ID");
  }

  const company = await Company.findById(companyId);
  if (!company) {
    throw new AppError(StatusCodes.NOT_FOUND, "Company not found");
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { activeCompany: new mongoose.Types.ObjectId(companyId) }, // ✅ proper ObjectId
    { returnDocument:"after", runValidators:true },
  )
    .select("-password")
    .populate("activeCompany", "name email logo");

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  return user;
};

// ── Update ────────────────────────────────────────────────────────────────
const updateCompany = async (
  id: string,
  payload: Partial<ICompany>,
  userId: string,
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid company ID");
  }

  const company = await Company.findByIdAndUpdate(
    id,
    { ...payload, updatedBy: userId },
    {      returnDocument: "after",
      runValidators: true,},
  );

  if (!company) {
    throw new AppError(StatusCodes.NOT_FOUND, "Company not found");
  }

  return company;
};

// ── toggleCompanyStatus ────────────────────────────────────────────────────────────────
const toggleCompanyStatus = async (id: string, userId: string) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid company ID");
  }

  const company = await Company.findById(id);

  if (!company) {
    throw new AppError(StatusCodes.NOT_FOUND, "Company not found");
  }

  company.isActive = !company.isActive;
  company.updatedBy = new mongoose.Types.ObjectId(userId);

  await company.save();

  return company;
};
// ── Delete ────────────────────────────────────────────────────────────────
const deleteCompanyPermanently = async (id: string) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid company ID");
  }

  const company = await Company.findByIdAndDelete(id);

  if (!company) {
    throw new AppError(StatusCodes.NOT_FOUND, "Company not found");
  }

  return company;
};


export const companyServices = {
  createCompany,
  getAllCompanies,
  getSingleCompany,
  selectActiveCompany,
  updateCompany,
  toggleCompanyStatus,
  deleteCompanyPermanently
};
