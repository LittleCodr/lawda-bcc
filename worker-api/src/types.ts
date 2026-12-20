export interface Env {
  FRONTEND_ORIGIN: string;
  PAYU_URL: string;
  TELEGRAM_CHAT_ID: string;
  TELEGRAM_BOT_TOKEN: string;
  UNDERNEAT_TG_BOT_TOKEN?: string;
  NAMONARAYANA_TG_BOT_TOKEN?: string;
  BREVO_API_KEY: string;
  PAYU_MERCHANT_KEY: string;
  PAYU_MERCHANT_SALT: string;
  RAZORPAY_KEY_ID: string;
  RAZORPAY_KEY_SECRET: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  GEMINI_API_KEY: string;
  ONESIGNAL_API_KEY?: string;
}

export interface TrackingResult {
  status: string;
  statusDetail: string;
  stepIndex: number;
  phase: "processing" | "shipped" | "failed";
  courier: string;
  awb: string;
  edd: string;
  trackingUrl: undefined;
  refundNote: string | undefined;
}
