
import dotenv from 'dotenv';

dotenv.config()





interface EnvVar{
    PORT: number;
    MONGO_URI: string;
    JWT_SECRET: string;
    JWT_EXPIRES_IN: string;
    Frontend_URL: string;
}

const loadEnvVariables = (): EnvVar => {
  const requiredEnvVars: string[] = [
    "PORT",
    "MONGO_URI",
    "JWT_SECRET",
    "JWT_EXPIRES_IN",
    "Frontend_URL"
  ]

  requiredEnvVars.forEach((envVar)=>{
    if(!process.env[envVar]){
      throw new Error(`Environment variable ${envVar} is required but not defined.`)  

    }
  });
  return{
    PORT: Number(process.env.PORT),
    MONGO_URI: process.env.MONGO_URI as string,
    JWT_SECRET: process.env.JWT_SECRET as string,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN as string,
    Frontend_URL: process.env.Frontend_URL as string
  }

}

export const envVar = loadEnvVariables();