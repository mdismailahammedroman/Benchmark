import { StatusCodes } from "http-status-codes";
import { envVar } from "../../config/envVar";
import { AppError } from "../../helpers/AppError";
import { IUser, UserStatus } from "./user.interface";
import { User } from "./user.model"; 
import bcrypt from 'bcrypt';

// Register User
const registerUser = async (Payload: Partial<IUser>) => {
  // Ensure required fields are provided
  if (!Payload.email) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Email is required for registration.");
  }

  if (!Payload.password) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Password is required for registration.");
  }

  // Check if user already exists based on email
  const existingUser = await User.findOne({ email: Payload.email });
  if (existingUser) {
    throw new AppError(StatusCodes.BAD_REQUEST, "User already exists with this email.");
  }

  // Ensure that Payload.password is defined and is a string before passing it to bcrypt.hash()
  if (typeof Payload.password !== 'string') {
    throw new AppError(StatusCodes.BAD_REQUEST, "Password must be a valid string.");
  }

  // Hash the password with try-catch to handle unexpected errors
  let hashedPassword;
  try {
    hashedPassword = await bcrypt.hash(Payload.password, parseInt(envVar?.BCRYPT_SALT_ROUNDS || '10'));
  } catch (error) {
    throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, "Error hashing the password.");
  }

  // Create new user
  const newUser = await User.create({
    ...Payload,
    password: hashedPassword,  // Store the hashed password
    status: UserStatus.PENDING, // Assuming user starts with a pending status
  });

  // Return the newly created user (you can exclude the password field)
  return newUser;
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

export const UserService = {
  registerUser,
  getMyProfile
};