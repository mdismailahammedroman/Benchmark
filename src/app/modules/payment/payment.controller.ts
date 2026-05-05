import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { paymentService } from "./payment.service";
import { PaymentMethod } from "./payment.interface";

const createPaymentIntent = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const { reportId, paymentMethod } = req.body;
  
  const result = await paymentService.createPaymentIntent(
    userId,
    reportId,
    paymentMethod as PaymentMethod || PaymentMethod.CARD
  );
  
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Payment intent created",
    data: result,
  });
});

const getPaymentStatus = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const paymentId = req.params.id as string;
  
  const result = await paymentService.getPaymentStatus(userId, paymentId);
  
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Payment status retrieved",
    data: result,
  });
});

const getPaymentHistory = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  
  const result = await paymentService.getPaymentHistory(userId, {
    page: Number(req.query.page),
    limit: Number(req.query.limit),
  });
  
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Payment history retrieved",
    data: result.data,
    meta: result.meta,
  });
});

const downloadInvoice = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const paymentId = req.params.id as string;
  
  const result = await paymentService.downloadInvoice(userId, paymentId);
  
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="invoice-${result.invoiceNumber}.pdf"`
  );
  
  res.send(result.pdfBuffer);
});

export const paymentController = {
  createPaymentIntent,
  getPaymentStatus,
  getPaymentHistory,
  downloadInvoice,
};