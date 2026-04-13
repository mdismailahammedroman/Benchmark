import  bcrypt  from 'bcrypt';
import { envVar } from '../config/envVar.ts';


export const generateOTP = () => {
  return Math.floor(100000+Math.random()*900000).toString()

}
export const hashOtp = (otp: string) => bcrypt.hashSync(otp, envVar.BCRYPT_SALT_ROUNDS);