import mongoose from "mongoose";
import { StatusCodes } from "http-status-codes";
import { Company } from "./company.model";
import { User } from "../user/user.model";
import { AppError } from "../../helpers/AppError";
import type { ICompany } from "./company.interface";

// ── Create Company ─────────────────────────────────────────────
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

  // ✅ Add + set current
  await User.findByIdAndUpdate(userId, {
    $addToSet: { activeCompanies: company._id },
    currentCompany: company._id,
  });

  return company;
};


// ── Get All Companies ──────────────────────────────────────────
const getAllCompanies = async () => {
  return Company.find({ isActive: true }).sort({ createdAt: -1 });
};

// ── Get Single Company ─────────────────────────────────────────
const getSingleCompany = async (id: string) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, "Invalid company ID");
  }

  const company = await Company.findById(id);
  if (!company) throw new AppError(404, "Company not found");

  return company;
};

// ── Update Company (with ownership check) ──────────────────────
const updateCompany = async (
  id: string,
  payload: Partial<ICompany>,
  userId: string,
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, "Invalid company ID");
  }

  const company = await Company.findOneAndUpdate(
    { _id: id, createdBy: userId }, // ✅ secure
    { ...payload, updatedBy: userId },
    { new: true, runValidators: true },
  );

  if (!company) {
    throw new AppError(403, "Not authorized to update this company");
  }

  return company;
};

// ── Toggle Status ─────────────────────────────────────────────
const toggleCompanyStatus = async (id: string, userId: string) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, "Invalid company ID");
  }

  const company = await Company.findById(id);
  if (!company) throw new AppError(404, "Company not found");

  company.isActive = !company.isActive;
  company.updatedBy = new mongoose.Types.ObjectId(userId);

  await company.save();

  return company;
};

// ── selectCompany ────────────────────────────────────────────────────
const selectCompany = async (userId: string, companyId: string) => {
  if (!mongoose.isValidObjectId(companyId)) {
    throw new AppError(400, "Invalid company ID");
  }

  const user = await User.findById(userId);
  if (!user) throw new AppError(404, "User not found");

  const isMember = user.activeCompanies.some((id) => id.equals(companyId));

  if (!isMember) {
    user.activeCompanies.push(new mongoose.Types.ObjectId(companyId));
  }
  user.currentCompany = new mongoose.Types.ObjectId(companyId);

  await user.save();

  return user;
};

// ── Remove Company From User ──────────────────────────────────
const removeCompanyFromUser = async (
  userId: string,
  companyId: string,
) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError(404, "User not found");

  user.activeCompanies = user.activeCompanies.filter(
    (id) => !id.equals(companyId),
  );

  if (user.currentCompany?.equals(companyId)) {
    user.currentCompany = null;
  }

  await user.save();

  return user;
};

// ── Delete Company (with cleanup) ─────────────────────────────
const deleteCompanyPermanently = async (id: string, userId: string, userRole: string) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, "Invalid company ID");
  }

  const company = await Company.findById(id);
  if (!company) throw new AppError(404, "Company not found");

  // ✅ Check authorization
  if (userRole !== "admin" && company.createdBy.toString() !== userId) {
    throw new AppError(403, "Not authorized to delete this company");
  }

  const deletedCompany = await Company.findByIdAndDelete(id);

  // Cleanup users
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
  getAllCompanies,
  getSingleCompany,
  updateCompany,
  selectCompany,
  toggleCompanyStatus,
  removeCompanyFromUser,
  deleteCompanyPermanently,
};