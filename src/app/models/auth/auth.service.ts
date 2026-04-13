
import { StatusCodes } from "http-status-codes"
import { AppError } from "../../helpers/AppError.ts"
import { User } from "../user/user.model.ts"
import { UserStatus } from "../user/user.interface.ts"


// Forget Password
const forgetPassword=async(userId:string)=>{
  const user= await User.findById(userId)
  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "user Not Found")

  }
  if (!user.isVerified) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "user in not verified")
  }

  if (user.status !==UserStatus.ACTIVE) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "user in not ACTIVE")
  }


}

// Reset Password
// Change Password
// Verify / Email Confirmation

export const authServices={
  forgetPassword,
}