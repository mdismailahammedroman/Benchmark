// modules/payment/payment.interface.ts
import { Types } from "mongoose";

export enum PaymentStatus {
  PENDING = "pending",
  SUCCEEDED = "succeeded",
  FAILED = "failed",
  REFUNDED = "refunded",
}

export enum PaymentMethod {
  CARD = "card",
  PAYPAL = "paypal",
}

export interface IPayment {
  _id: Types.ObjectId;
  
  user: Types.ObjectId;
  company: Types.ObjectId;
  report: Types.ObjectId;
  
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod: PaymentMethod;
  
  stripePaymentIntentId: string;
  stripeCustomerId?: string;
  
  invoiceNumber: string;
  invoiceUrl?: string;
  invoicePdf?: string;
  
  description: string;
  metadata?: Record<string, unknown>;
  
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}