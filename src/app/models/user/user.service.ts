import { StatusCodes } from "http-status-codes";
import { envVar } from "../../config/envVar.ts";
import { AppError } from "../../helpers/AppError.ts";
import { User } from "./user.model.ts";
import bcrypt from "bcrypt";
import { userRole, UserStatus, type IUpdateUser, type IUser } from "./user.interface.ts";
import { pick } from "../../utils/pick.ts";
import { buildPaginationMeta } from "../../utils/pagination.ts";
import { QueryBuilder } from "../../utils/queryBuilder.ts";

// Register User
const registerUser = async (Payload: Partial<IUser>) => {
  // Ensure required fields are provided
  if (!Payload.email) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "Email is required for registration.",
    );
  }

  if (!Payload.password) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "Password is required for registration.",
    );
  }

  // Check if user already exists based on email
  const existingUser = await User.findOne({ email: Payload.email });
  if (existingUser) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "User already exists with this email.",
    );
  }

  // Ensure that Payload.password is defined and is a string before passing it to bcrypt.hash()
  if (typeof Payload.password !== "string") {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "Password must be a valid string.",
    );
  }

  // Hash the password with try-catch to handle unexpected errors
  let hashedPassword;
  try {
    hashedPassword = await bcrypt.hash(
      Payload.password,
      parseInt(envVar?.BCRYPT_SALT_ROUNDS || "10"),
    );
  } catch (error) {
    throw new AppError(
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Error hashing the password.",
    );
  }

  // Create new user
  const newUser = await User.create({
    ...Payload,
    password: hashedPassword, // Store the hashed password
    status: UserStatus.PENDING, // Assuming user starts with a pending status
  });
  const safeUser = await User.findById(newUser._id).select("-password");

  return safeUser;
};

// Get My Profile
const getMyProfile = async (userId: string) => {
  // Find the user and exclude the password field
  const user = await User.findById(userId).select("-password");
  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found.");
  }

  // Check if the user is verified
  if (!user.isVerified) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "User is not verified.");
  }

  // Check if the user is active
  if (user.status !== UserStatus.ACTIVE) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "User is not active.");
  }

  return user;
};

// Update My Profile
const updateMyProfile = async (userId: string, update: Partial<IUpdateUser>) => {
  const existUser = await User.findById(userId).select("-password");
  if (!existUser) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  if (!existUser.isVerified) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "User is not verified");
  }

  if (existUser.status !== UserStatus.ACTIVE) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "User is not active");
  }

  // Pick only allowed fields to prevent unwanted updates
  const allowedFields: (keyof IUpdateUser)[] = ["fullName", "phoneNumber"];
  const safeUpdate = pick(update, allowedFields);

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: safeUpdate },
    { new: true, runValidators: true }
  ).select("-password");

  return updatedUser;
};


// Admin / User Management
// GET /api/v1/users → List all users
const getAllUsers = async (adminId: string, queryParams: any) => {
  // 1️⃣ Check if requester is admin
  const admin = await User.findById(adminId).select("-password");
  if (!admin) {
    throw new AppError(StatusCodes.NOT_FOUND, "Admin not found");
  }
  if (admin.role !== userRole.ADMIN) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "You are not authorized");
  }

  // 2️⃣ Build query using QueryBuilder
  const query = new QueryBuilder(User.find(), queryParams)
    .search(["fullName", "email"])
    .filter()
    .sort()
    .fields()
    .paginate()
    .build();

  const users = await query;

  // 3️⃣ Pagination metadata
  const totalCount = await User.countDocuments();
  const meta = buildPaginationMeta(
    totalCount,
    Number(queryParams.page) || 1,
    Number(queryParams.limit) || 10
  );

  return { users, meta };
};


export const UserService = {
  registerUser,
  getMyProfile,
  updateMyProfile,
  getAllUsers,

};
