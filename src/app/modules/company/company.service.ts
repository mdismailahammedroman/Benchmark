import mongoose from "mongoose";
import { StatusCodes } from "http-status-codes";
import { Company } from "./company.model";
import { User } from "../user/user.model";
import { AppError } from "../../helpers/AppError";
import type { ICompany } from "./company.interface";

// ── create company ─────────────────────────────────────────────

const createCompany = async (payload: Partial<ICompany>, userId: string) => {
  if (!payload.email) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Company email is required");
  }

  const email = payload.email.toLowerCase().trim();

  const exists = await Company.findOne({ email });
  if (exists) {
    throw new AppError(StatusCodes.CONFLICT, "Company already exists");
  }

  const company = await Company.create({
    ...payload,
    email,
    createdBy: userId,
  });

  await User.findByIdAndUpdate(userId, {
    $addToSet: { activeCompanies: company._id },
    currentCompany: company._id,
  });

  return company;
};

// ── get my company ─────────────────────────────────────────────

const getMyCompany = async (userId: string) => {
  const user = await User.findById(userId).populate("currentCompany");

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  if (!user.currentCompany) {
    throw new AppError(StatusCodes.NOT_FOUND, "No active company selected");
  }

  return user.currentCompany;
};

// ── get all company ─────────────────────────────────────────────

const getAllCompanies = async () => {
  return Company.find({ isActive: true }).sort({ createdAt: -1 });
};

// ── get company with id ─────────────────────────────────────────────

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

// ── update company Id ─────────────────────────────────────────────

const updateCompany = async (
  id: string,
  payload: Partial<ICompany>,
  userId: string,
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid company ID");
  }

  if (payload.email) {
    payload.email = payload.email.toLowerCase().trim();
  }

  const company = await Company.findOneAndUpdate(
    { _id: id, createdBy: userId },
    { ...payload, updatedBy: userId },
    { new: true, runValidators: true },
  );

  if (!company) {
    throw new AppError(
      StatusCodes.FORBIDDEN,
      "Not authorized to update this company",
    );
  }

  return company;
};

// ──  toggle comapny status ─────────────────────────────────────────────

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

// ── select company ─────────────────────────────────────────────

const selectCompany = async (userId: string, companyId: string) => {
  if (!mongoose.isValidObjectId(companyId)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid company ID");
  }

  const company = await Company.findOne({
    _id: companyId,
    isActive: true,
  });

  if (!company) {
    throw new AppError(StatusCodes.NOT_FOUND, "Company not found or inactive");
  }

  const user = await User.findById(userId);

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  const isMember = user.activeCompanies.some((id) => id.equals(companyId));

  if (!isMember) {
    user.activeCompanies.push(new mongoose.Types.ObjectId(companyId));
  }

  user.currentCompany = new mongoose.Types.ObjectId(companyId);

  await user.save();

  return user;
};

// ── remove company frome user─────────────────────────────────────────────

const removeCompanyFromUser = async (userId: string, companyId: string) => {
  if (!mongoose.isValidObjectId(companyId)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid company ID");
  }

  const user = await User.findById(userId);

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  user.activeCompanies = user.activeCompanies.filter(
    (id) => !id.equals(companyId),
  );

  if (user.currentCompany?.equals(companyId)) {
    user.currentCompany = null;
  }

  await user.save();

  return user;
};

// ──delete company parmanently─────────────────────────────────────────────

const deleteCompanyPermanently = async (
  id: string,
  userId: string,
  userRole: string,
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid company ID");
  }

  const company = await Company.findById(id);

  if (!company) {
    throw new AppError(StatusCodes.NOT_FOUND, "Company not found");
  }

  if (userRole !== "admin" && company.createdBy.toString() !== userId) {
    throw new AppError(
      StatusCodes.FORBIDDEN,
      "Not authorized to delete this company",
    );
  }

  const deletedCompany = await Company.findByIdAndDelete(id);

  await User.updateMany(
    { activeCompanies: id },
    {
      $pull: { activeCompanies: id },
      $unset: { currentCompany: "" },
    },
  );

  return deletedCompany;
};

export const companyServices = {
  createCompany,
  getMyCompany,
  getAllCompanies,
  getSingleCompany,
  updateCompany,
  selectCompany,
  toggleCompanyStatus,
  removeCompanyFromUser,
  deleteCompanyPermanently,
};
