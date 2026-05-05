import { StatusCodes } from "http-status-codes";
import { envVar } from "../../config/envVar";
import { AppError } from "../../helpers/AppError";
import { User } from "./user.model";
import bcrypt from "bcrypt";
import { pick } from "../../utils/pick";
import { buildPaginationMeta } from "../../utils/pagination";
import { QueryBuilder } from "../../utils/queryBuilder";
import { otpServices } from "../otp/otp.service";
import { IUpdateUser, IUser, userRole, UserStatus } from "./user.interface";

// ── Register ──────────────────────────────────────────────────────────────
const registerUser = async (payload: Partial<IUser>) => {
  if (!payload.email || !payload.password || !payload.fullName) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Missing required fields");
  }

  const existingUser = await User.findOne({ email: payload.email });
  if (existingUser) {
    throw new AppError(StatusCodes.CONFLICT, "User already exists");
  }

  const hashedPassword = await bcrypt.hash(
    payload.password,
    parseInt(envVar.BCRYPT_SALT_ROUNDS || "10"),
  );

  const newUser = await User.create({
    fullName: payload.fullName,
    email: payload.email,
    password: hashedPassword,
    status: UserStatus.PENDING,
    isVerified: false,
  });

  // Send OTP for email verification
  try {
    await otpServices.sendOtpForNewUser(newUser.email);
  } catch (error) {
    console.error("OTP failed:", error);
  }

  const user = await User.findById(newUser._id).select("-password");
  return { user };
};

// ── Get My Profile ────────────────────────────────────────────────────────
const getMyProfile = async (userId: string) => {
  const user = await User.findById(userId)
    .select("-password")
    .populate("activeCompanies", "name email logo")
    .populate("currentCompany", "name email logo");

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }
  if (!user.isVerified) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "Email not verified");
  }
  if (user.status !== UserStatus.ACTIVE) {
    throw new AppError(StatusCodes.FORBIDDEN, "Account is not active");
  }

  return user;
};

// ── Update My Profile ─────────────────────────────────────────────────────
const updateMyProfile = async (
  userId: string,
  update: Partial<IUpdateUser>,
) => {
  const existUser = await User.findById(userId).select("-password");
  if (!existUser) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }
  if (!existUser.isVerified) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "Email not verified");
  }
  if (existUser.status !== UserStatus.ACTIVE) {
    throw new AppError(StatusCodes.FORBIDDEN, "Account is not active");
  }

  const allowedFields: (keyof IUpdateUser)[] = [
    "fullName",
    "phoneNumber",
    "address",
    "profilePicture",
  ];
  const safeUpdate = pick(update, allowedFields);

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: safeUpdate },
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).select("-password");

  return updatedUser;
};

// ── Admin: Get All Users ──────────────────────────────────────────────────
const getAllUsers = async (
  adminId: string,
  queryParams: Record<string, unknown>,
) => {
  const admin = await User.findById(adminId);
  if (!admin) {
    throw new AppError(StatusCodes.NOT_FOUND, "Admin not found");
  }
  if (admin.role !== userRole.ADMIN) {
    throw new AppError(StatusCodes.FORBIDDEN, "Not authorized");
  }

  const queryBuilder = new QueryBuilder(User.find(), queryParams)
    .search(["fullName", "email"])
    .filter()
    .sort()
    .fields()
    .paginate();

  const users = await queryBuilder.build();

  // ✅ Count with filters applied — not a bare countDocuments()
  const totalCount = await User.countDocuments({
    isDeleted: false,
    ...(queryParams.status ? { status: queryParams.status } : {}),
  });

  const meta = buildPaginationMeta(
    totalCount,
    Number(queryParams.page) || 1,
    Number(queryParams.limit) || 10,
  );

  return { users, meta };
};

// ── Admin: Get Single User ────────────────────────────────────────────────
const getUserByAdmin = async (adminId: string, userId: string) => {
  const admin = await User.findById(adminId);
  if (!admin || admin.role !== userRole.ADMIN) {
    throw new AppError(StatusCodes.FORBIDDEN, "Not authorized");
  }

  const user = await User.findById(userId)
    .select("-password")
    .populate("activeCompanies", "name email")
    .populate("currentCompany", "name email");

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  return user;
};

// ── Admin: Update User ────────────────────────────────────────────────────
const updateUserByAdmin = async (
  adminId: string,
  userId: string,
  update: Partial<IUpdateUser>,
) => {
  const admin = await User.findById(adminId);
  if (!admin || admin.role !== userRole.ADMIN) {
    throw new AppError(StatusCodes.FORBIDDEN, "Not authorized");
  }

  const allowedFields: (keyof IUpdateUser)[] = [
    "fullName",
    "phoneNumber",
    "address",
    "profilePicture",
  ];
  const safeUpdate = pick(update, allowedFields);

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: safeUpdate },
    { returnDocument: "after", runValidators: true },
  ).select("-password");

  if (!updatedUser) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  return updatedUser;
};

// ── Admin: Update Role ────────────────────────────────────────────────────
const updateUserRoleByAdmin = async (
  adminId: string,
  userId: string,
  newRole: userRole,
) => {
  const admin = await User.findById(adminId);
  if (!admin || admin.role !== userRole.ADMIN) {
    throw new AppError(StatusCodes.FORBIDDEN, "Not authorized");
  }

  if (!Object.values(userRole).includes(newRole)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid role value");
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  // 👉 same role case
  if (user.role === newRole) {
    return {
      updated: false,
      user: null,
    };
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { role: newRole },
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).select("-password");

  return {
    updated: true,
    user: updatedUser,
  };
};

// ── Delete User (soft) ────────────────────────────────────────────────────
const deleteUser = async (requesterId: string, userId: string) => {
  const requester = await User.findById(requesterId);
  if (!requester) {
    throw new AppError(StatusCodes.NOT_FOUND, "Requester not found");
  }

  // Only admin or the user themselves
  if (requester.role !== userRole.ADMIN && requesterId !== userId) {
    throw new AppError(StatusCodes.FORBIDDEN, "Not authorized");
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  // ✅ Soft delete — preserves referential integrity
  await User.findByIdAndUpdate(userId, {
    isDeleted: true,
    status: UserStatus.BLOCKED,
    activeCompanies: [],
    currentCompany: null,
  });

  return { message: "User deleted successfully" };
};

export const UserService = {
  registerUser,
  getMyProfile,
  updateMyProfile,
  getAllUsers,
  getUserByAdmin,
  updateUserByAdmin,
  updateUserRoleByAdmin,
  deleteUser,
};
