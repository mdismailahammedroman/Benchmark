import mongoose from "mongoose";
import { userRole } from "./user.interface";
import { profile } from "node:console";


const userSchema = new mongoose.Schema(
  {
    fullName: {
      type:String,
      required:true,
    },
    email:{
      type:String,
      required:true,
      unique:true,
      lowercase:true,
    },
    password:{
      type:String,
      required:true,
    },
    role:{
      type:String,
      required:true,
  enum: Object.values(userRole),
  default:userRole.USER
    },
    isVerified:{
      type:Boolean,
      default:false,
    },
  isActive:{
    type:Boolean,
    default:false,
  },
  isBlocked:{
    type:Boolean,
    default:false,
  },
  isDeleted:{
    type:Boolean,
    default:false,

  },
  profilePricture:{
    type:String,  
  },
  lastLogin:{
    type:Date,  
  },
  address:{
    type:String,  
  },
  phoneNumber:{
    type:String,  
  },
  updatedBy:{
    type:String,  
  },
    
}
  
)