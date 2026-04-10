import { userRole } from "../app/models/user/user.interface";

export interface AuthJwtPayload {
  userId: string;
  role: userRole;
  email: string;
}
