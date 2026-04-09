import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";


export const notFound =(req: Request, res: Response, next: NextFunction) => {
    const error = new Error(`can't find ${req.originalUrl} on this server`);
    res.status(StatusCodes.NOT_FOUND).json({
      status:"fail",
      message:error.message,
    })
};