import type { Analytics } from "firebase/analytics";
import { whenIdle } from "./when-idle";

type Sdk = typeof import("firebase/analytics");
type Job = (sdk: Sdk, analytics: Analytics) => void;

/** Event details in the shape Google Analytics expects, with the few fields the Meta Pixel also reads. */
interface EventParams {
  items?: { item_id?: string }[];
  value?: number;
  currency?: string;
  transaction_id?: string;
  skip_meta_pageview?: boolean;
  [key: string]: unknown;
}

type PixelWindow = Window & { fbq?: (action: string, event: string, params?: object) => void };

let ready: Promise<[Sdk, Analytics] | null> | null = null;

/** Google Analytics loads after the page is usable; events sent before that wait their turn. */
function loadAnalytics() {
  return (ready ??= new Promise((resolve) =>
    whenIdle(async () => {
      try {
        const [sdk, { app }] = await Promise.all([import("firebase/analytics"), import("./firebase-app")]);
        resolve((await sdk.isSupported()) ? [sdk, sdk.getAnalytics(app)] : null);
      } catch {
        resolve(null);
      }
    })
  ));
}

function withAnalytics(job: Job) {
  if (typeof window === "undefined") return;
  loadAnalytics().then((loaded) => loaded && job(...loaded));
}

export const logAppEvent = (eventName: string, eventParams?: EventParams) => {
  // 1. Google Analytics (Firebase)
  withAnalytics((sdk, analytics) => sdk.logEvent(analytics, eventName, eventParams));
  // 2. Meta Pixel Tracking
  const fbq = typeof window === "undefined" ? undefined : (window as PixelWindow).fbq;
  if (fbq) {
    switch (eventName) {
      case 'page_view':
        if (!eventParams?.skip_meta_pageview) {
          fbq('track', 'PageView');
        }
        break;
      case 'view_item':
        fbq('track', 'ViewContent', {
          content_ids: eventParams?.items?.map((i) => i.item_id) || [],
          content_type: 'product',
          value: eventParams?.value,
          currency: eventParams?.currency || 'INR'
        });
        break;
      case 'add_to_cart':
        fbq('track', 'AddToCart', {
          content_ids: eventParams?.items?.map((i) => i.item_id) || [],
          content_type: 'product',
          value: eventParams?.value,
          currency: eventParams?.currency || 'INR'
        });
        break;
      case 'begin_checkout':
        fbq('track', 'InitiateCheckout', {
          value: eventParams?.value,
          currency: eventParams?.currency || 'INR',
          num_items: eventParams?.items?.length || 1
        });
        break;
      case 'add_payment_info':
        fbq('track', 'AddPaymentInfo', {
          value: eventParams?.value,
          currency: eventParams?.currency || 'INR'
        });
        break;
      case 'purchase':
        fbq('track', 'Purchase', {
          value: eventParams?.value,
          currency: eventParams?.currency || 'INR',
          content_ids: eventParams?.items?.map((i) => i.item_id) || []
        });
        break;
      case 'payment_abort':
      case 'checkout_drop':
      case 'payment_error':
        // Custom events for Meta Pixel
        fbq('trackCustom', eventName, eventParams);
        break;
      default:
        fbq('trackCustom', eventName, eventParams);
    }
  }
};

export const setAppUserProperties = (properties: Record<string, unknown>) => {
  withAnalytics((sdk, analytics) => sdk.setUserProperties(analytics, properties));
};
