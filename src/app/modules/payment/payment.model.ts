// modules/payment/payment.model.ts
import { Schema, model, Model } from "mongoose";
import { IPayment, PaymentStatus, PaymentMethod } from "./payment.interface";

interface PaymentModel extends Model<IPayment> {
  generateInvoiceNumber(): Promise<string>;
}

const paymentSchema = new Schema<IPayment, PaymentModel>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    company: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },
    report: {
      type: Schema.Types.ObjectId,
      ref: "Report",
      required: true,
      unique: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      required: true,
      default: "gbp",
      uppercase: true,
    },
    status: {
      type: String,
      enum: Object.values(PaymentStatus),
      default: PaymentStatus.PENDING,
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: Object.values(PaymentMethod),
      required: true,
    },
    stripePaymentIntentId: {
      type: String,
      required: true,
      unique: true,
    },
    stripeCustomerId: {
      type: String,
      default: null,
    },
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
    },
    invoiceUrl: {
      type: String,
      default: null,
    },
    invoicePdf: {
      type: String,
      default: null,
    },
    description: {
      type: String,
      required: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Static method to generate invoice number
paymentSchema.statics.generateInvoiceNumber =
  async function (): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.countDocuments({
      createdAt: {
        $gte: new Date(year, 0, 1),
        $lt: new Date(year + 1, 0, 1),
      },
    });
    return `INV-${year}-${String(count + 1).padStart(6, "0")}`;
  };

// ✅ Correct way - without 'next' parameter
paymentSchema.pre("save", async function () {
  if (this.isNew && !this.invoiceNumber) {
    const PaymentModel = this.constructor as PaymentModel;
    this.invoiceNumber = await PaymentModel.generateInvoiceNumber();
  }
});

// Indexes
paymentSchema.index({ user: 1, createdAt: -1 });

export const Payment = model<IPayment, PaymentModel>("Payment", paymentSchema);
