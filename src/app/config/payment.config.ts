import Stripe from "stripe";
import { envVar } from "./envVar";


export const stripe = new Stripe(envVar.STRIPE.STRIPE_SECRET_KEY || "", {
  apiVersion: "2026-04-22.dahlia",
  typescript: true,
});

export const PAYMENT_CONFIG = {
  currency: "gbp",
  reportPriceGBP: 25.00, // Price per report
  successUrl: `${envVar.Frontend_URL}/payment/success`,
  cancelUrl: `${envVar.Frontend_URL}/payment/cancel`,
  webhookSecret: envVar.STRIPE.STRIPE_WEBHOOK_SECRET,
};