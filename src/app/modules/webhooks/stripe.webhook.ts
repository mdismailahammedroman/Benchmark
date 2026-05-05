import { Request, Response } from "express";
import { paymentService } from "../../modules/payment/payment.service";
import { PAYMENT_CONFIG, stripe } from "../../config/payment.config";


export const handleStripeWebhook = async (req: Request, res: Response) => {
  const sig = req.headers["stripe-signature"] as string;
  
  let event;
  
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      PAYMENT_CONFIG.webhookSecret
    );
  } catch (err:any) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  
  switch (event.type) {
    case "payment_intent.succeeded":
      const paymentIntent = event.data.object;
      await paymentService.confirmPayment(paymentIntent.id);
      break;
      
    case "payment_intent.payment_failed":
      // Handle failed payment
      break;
  }
  
  res.json({ received: true });
};