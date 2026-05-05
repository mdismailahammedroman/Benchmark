// modules/payment/payment.service.ts
import fs from "fs";
import path from "path";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../../helpers/AppError";
import { stripe, PAYMENT_CONFIG } from "../../config/payment.config";
import { User } from "../user/user.model";
import { Company } from "../company/company.model";
import { Payment } from "./payment.model";
import { PaymentStatus, PaymentMethod } from "./payment.interface";
import { generateInvoicePDF } from "./invoice-generator.service";
import { Report } from "../reports/report.model";
import { ReportStatus } from "../reports/report.interface";
import { Types } from "mongoose";

const INVOICE_STORAGE_DIR = path.join(process.cwd(), "logs", "invoices");

const ensureDirectory = async (dir: string) => {
  if (!fs.existsSync(dir)) {
    await fs.promises.mkdir(dir, { recursive: true });
  }
};

// ── Create Payment Intent ─────────────────────────────────
const createPaymentIntent = async (
  userId: string,
  reportId: string,
  paymentMethod: PaymentMethod = PaymentMethod.CARD
) => {
  const user = await User.findById(userId).select("email fullName");
  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  const report = await Report.findById(reportId);
  if (!report) {
    throw new AppError(StatusCodes.NOT_FOUND, "Report not found");
  }

  const existingPayment = await Payment.findOne({ report: reportId });
  if (existingPayment && existingPayment.status === PaymentStatus.SUCCEEDED) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Report already paid for");
  }

  const amount = report.priceGBP || PAYMENT_CONFIG.reportPriceGBP;
  const amountInPence = Math.round(amount * 100);

  let stripeCustomerId = existingPayment?.stripeCustomerId;
  
  if (!stripeCustomerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      name: user.fullName,
      metadata: { userId },
    });
    stripeCustomerId = customer.id;
  }

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountInPence,
    currency: PAYMENT_CONFIG.currency,
    customer: stripeCustomerId,
    payment_method_types: ["card"],
    metadata: {
      userId,
      reportId,
      reportNumber: report.reportNumber,
      projectId: report.project.toString(),
    },
    description: `Report Payment: ${report.title}`,
  });

  const payment = await Payment.create({
    user: userId,
    company: report.company,
    report: reportId,
    amount,
    currency: PAYMENT_CONFIG.currency,
    status: PaymentStatus.PENDING,
    paymentMethod,
    stripePaymentIntentId: paymentIntent.id,
    stripeCustomerId,
    description: `Payment for report: ${report.title}`,
  });

  return {
    clientSecret: paymentIntent.client_secret,
    paymentId: payment._id,
    amount,
    currency: PAYMENT_CONFIG.currency,
  };
};

// ── Confirm Payment ─────────────────────────────────
const confirmPayment = async (paymentIntentId: string) => {
  const payment = await Payment.findOne({ stripePaymentIntentId: paymentIntentId });
  
  if (!payment) {
    throw new AppError(StatusCodes.NOT_FOUND, "Payment not found");
  }

  // ✅  project populate 
  const report = await Report.findById(payment.report)
    .populate<{ project: { _id: Types.ObjectId; name: string } }>("project", "name");
  
  if (!report) {
    throw new AppError(StatusCodes.NOT_FOUND, "Report not found");
  }

  const company = await Company.findById(payment.company);
  const user = await User.findById(payment.user);

  payment.status = PaymentStatus.SUCCEEDED;
  payment.paidAt = new Date();
  await payment.save();

  await ensureDirectory(INVOICE_STORAGE_DIR);

  // ✅ project name
  const projectName = report.project && typeof report.project === "object" && "name" in report.project 
    ? report.project.name 
    : "N/A";

  const invoiceBuffer = await generateInvoicePDF({
    invoiceNumber: payment.invoiceNumber,
    date: payment.paidAt,
    company: company ? {
      name: company.name,
      email: company.email,
      address: company.address,
      phone: company.phone,
    } : null,
    user: user ? {
      fullName: user.fullName,
      email: user.email,
      address: user.address,
    } : null,
    report: {
      reportNumber: report.reportNumber,
      title: report.title,
      project: {
        name: projectName,
      },
    },
    amount: payment.amount,
    currency: payment.currency,
  });

  const invoiceFileName = `${payment.invoiceNumber}.pdf`;
  const invoicePath = path.join(INVOICE_STORAGE_DIR, invoiceFileName);
  await fs.promises.writeFile(invoicePath, invoiceBuffer);

  report.isPaid = true;
  report.payment = payment._id;
  report.status = ReportStatus.PROCESSING;
  await report.save();

  payment.invoicePdf = invoicePath;
  payment.invoiceUrl = `/api/v1/payments/invoice/${payment._id}`;
  await payment.save();

  return payment;
};
// ── Get Payment Status ─────────────────────────────────
const getPaymentStatus = async (userId: string, paymentId: string) => {
  const payment = await Payment.findOne({
    _id: paymentId,
    user: userId,
  }).populate("report", "reportNumber title");

  if (!payment) {
    throw new AppError(StatusCodes.NOT_FOUND, "Payment not found");
  }

  return payment;
};

// ── Get Payment History ─────────────────────────────────
const getPaymentHistory = async (
  userId: string,
  queryParams: { page?: number; limit?: number }
) => {
  const page = Math.max(1, queryParams.page || 1);
  const limit = Math.min(50, queryParams.limit || 10);
  const skip = (page - 1) * limit;

  const [payments, totalCount] = await Promise.all([
    Payment.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("report", "reportNumber title")
      .lean(),
    Payment.countDocuments({ user: userId }),
  ]);

  return {
    data: payments,
    meta: {
      totalCount,
      totalPages: Math.ceil(totalCount / limit),
      currentPage: page,
      limit,
    },
  };
};

// ── Download Invoice ─────────────────────────────────
const downloadInvoice = async (userId: string, paymentId: string) => {
  const payment = await Payment.findOne({
    _id: paymentId,
    user: userId,
    status: PaymentStatus.SUCCEEDED,
  });

  if (!payment) {
    throw new AppError(StatusCodes.NOT_FOUND, "Payment or invoice not found");
  }

  if (!payment.invoicePdf) {
    throw new AppError(StatusCodes.NOT_FOUND, "Invoice not generated yet");
  }

  if (!fs.existsSync(payment.invoicePdf)) {
    throw new AppError(StatusCodes.NOT_FOUND, "Invoice file not found");
  }

  const invoiceBuffer = await fs.promises.readFile(payment.invoicePdf);
  
  return {
    invoiceNumber: payment.invoiceNumber,
    pdfBuffer: invoiceBuffer,
  };
};

export const paymentService = {
  createPaymentIntent,
  confirmPayment,
  getPaymentStatus,
  getPaymentHistory,
  downloadInvoice,
};