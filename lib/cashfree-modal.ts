export interface CashfreeModalPayload {
  gateway: "cashfree";
  orderId: string;
  paymentId: string;
  cf_payment_id: string;
  amount?: string | number;
}

export interface OpenCashfreeModalOptions {
  orderId: string;
  amountInr: number;
  name: string;
  email: string;
  phone: string;
  uid?: string;
  productinfo?: string;
  redirectUrl?: string;
  onSuccess: (payload: CashfreeModalPayload) => void;
  onDismiss?: () => void;
  onError?: (error: Error) => void;
  onOpen?: () => void;
}

const MODAL_ROOT_ID = "octopus-cashfree-modal-root";
const IFRAME_ID = "octopus-cashfree-iframe";
const CASHFREE_PROXY_URL = "https://myinternships.online/cashfree-proxy";
const ALLOWED_PROXY_ORIGINS = [
  "https://myinternships.online",
  "https://www.myinternships.online",
  "http://localhost:3000",
  "http://localhost:5173",
];

export function closeCashfreeModal() {
  if (typeof document === "undefined") return;
  const existing = document.getElementById(MODAL_ROOT_ID);
  if (existing?.parentNode) {
    existing.parentNode.removeChild(existing);
  }
}

/**
 * Opens Cashfree's native modal inside a transparent cross-domain iframe hosted
 * on the approved origin (myinternships.online/cashfree-proxy) while keeping the
 * shopper seamlessly on buyoctopusperfume.in.
 */
export function openCashfreeModal(options: OpenCashfreeModalOptions) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  closeCashfreeModal();

  const previousOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";

  const cleanOrderId =
    options.orderId && /^[a-zA-Z0-9_-]{4,45}$/.test(options.orderId)
      ? options.orderId
      : `ORD-${Date.now()}`;

  const url = new URL(CASHFREE_PROXY_URL);
  url.searchParams.set("embed", "true");
  url.searchParams.set("iframe", "true");
  url.searchParams.set("source", "octopusperfumes");
  url.searchParams.set("brand", "octopusperfumes");
  url.searchParams.set("orderId", cleanOrderId);
  url.searchParams.set("order_id", cleanOrderId);
  url.searchParams.set("amount", Number(options.amountInr).toFixed(2));
  url.searchParams.set("plan", "octopus_order");
  url.searchParams.set("uid", options.uid || cleanOrderId);
  url.searchParams.set("name", options.name || "Customer");
  url.searchParams.set("firstname", options.name || "Customer");
  url.searchParams.set("email", options.email || "customer@checkout.local");
  url.searchParams.set("phone", (options.phone || "").replace(/\D/g, "").slice(-10) || "9999999999");
  url.searchParams.set(
    "productinfo",
    (options.productinfo || `Octopus Perfumes Order ${cleanOrderId}`).slice(0, 180)
  );

  const returnUrl =
    options.redirectUrl ||
    `${window.location.origin}/checkout/success?gateway=cashfree&order_id=${encodeURIComponent(cleanOrderId)}`;
  url.searchParams.set("returnUrl", returnUrl);
  url.searchParams.set("redirectUrl", returnUrl);

  const root = document.createElement("div");
  root.id = MODAL_ROOT_ID;
  root.style.position = "fixed";
  root.style.inset = "0";
  root.style.width = "100vw";
  root.style.height = "100dvh";
  root.style.zIndex = "2147483647";
  root.style.backgroundColor = "rgba(18, 16, 14, 0.55)";
  root.style.backdropFilter = "blur(4px)";

  // Luxury Octopus Obsidian-and-Gold loader shown until Cashfree modal paints
  const loaderCard = document.createElement("div");
  loaderCard.style.position = "fixed";
  loaderCard.style.top = "50%";
  loaderCard.style.left = "50%";
  loaderCard.style.transform = "translate(-50%, -50%)";
  loaderCard.style.backgroundColor = "#141210";
  loaderCard.style.border = "1px solid rgba(196, 154, 108, 0.35)";
  loaderCard.style.borderRadius = "16px";
  loaderCard.style.padding = "24px 28px";
  loaderCard.style.minWidth = "270px";
  loaderCard.style.textAlign = "center";
  loaderCard.style.boxShadow = "0 24px 48px rgba(0, 0, 0, 0.45)";
  loaderCard.style.fontFamily =
    "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

  const spinner = document.createElement("div");
  spinner.style.width = "36px";
  spinner.style.height = "36px";
  spinner.style.margin = "0 auto 14px";
  spinner.style.border = "3px solid rgba(255, 255, 255, 0.16)";
  spinner.style.borderTopColor = "#C49A6C";
  spinner.style.borderRadius = "9999px";
  if (typeof spinner.animate === "function") {
    spinner.animate(
      [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }],
      { duration: 750, iterations: Infinity }
    );
  }

  const label = document.createElement("p");
  label.textContent = "Connecting to Secure Checkout...";
  label.style.margin = "0";
  label.style.fontSize = "13px";
  label.style.fontWeight = "600";
  label.style.color = "#FAF8F5";

  const sublabel = document.createElement("p");
  sublabel.textContent = "UPI • Cards • NetBanking • Wallets";
  sublabel.style.margin = "6px 0 0";
  sublabel.style.fontSize = "11px";
  sublabel.style.color = "#B7AEA3";

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.textContent = "Cancel";
  cancelBtn.style.marginTop = "14px";
  cancelBtn.style.padding = "6px 14px";
  cancelBtn.style.borderRadius = "8px";
  cancelBtn.style.border = "1px solid rgba(255,255,255,0.2)";
  cancelBtn.style.backgroundColor = "transparent";
  cancelBtn.style.color = "#D6CFC5";
  cancelBtn.style.fontSize = "11px";
  cancelBtn.style.fontWeight = "600";
  cancelBtn.style.cursor = "pointer";

  loaderCard.appendChild(spinner);
  loaderCard.appendChild(label);
  loaderCard.appendChild(sublabel);
  loaderCard.appendChild(cancelBtn);

  const iframe = document.createElement("iframe");
  iframe.id = IFRAME_ID;
  iframe.src = url.toString();
  iframe.setAttribute("allow", "payment *; clipboard-read *; clipboard-write *");
  iframe.setAttribute("allowtransparency", "true");
  iframe.setAttribute("title", "Cashfree Secure Checkout");
  iframe.style.position = "fixed";
  iframe.style.inset = "0";
  iframe.style.width = "100%";
  iframe.style.height = "100%";
  iframe.style.border = "none";
  iframe.style.backgroundColor = "transparent";
  iframe.style.display = "block";

  root.appendChild(iframe);
  root.appendChild(loaderCard);

  let cleanedUp = false;
  let hasOpened = false;

  const openTimeout = window.setTimeout(() => {
    if (!hasOpened && !cleanedUp) {
      sublabel.textContent = "Taking longer than usual — click Cancel to retry";
    }
  }, 10000);

  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    window.clearTimeout(openTimeout);
    window.removeEventListener("message", handleMessage);
    window.removeEventListener("keydown", handleKeyDown);
    if (root.parentNode) {
      root.parentNode.removeChild(root);
    }
    document.body.style.overflow = previousOverflow;
  };

  cancelBtn.onclick = (e) => {
    e.stopPropagation();
    cleanup();
    options.onDismiss?.();
  };

  const handleMessage = (event: MessageEvent) => {
    if (
      !ALLOWED_PROXY_ORIGINS.some((origin) => event.origin.startsWith(origin)) &&
      event.origin !== window.location.origin
    ) {
      return;
    }

    const { type, payload, error } = (event.data || {}) as {
      type?: string;
      payload?: Record<string, unknown>;
      error?: string;
    };

    if (type === "SEAMLESS_PAYMENT_OPENED" || type === "CASHFREE_OPENED") {
      hasOpened = true;
      window.clearTimeout(openTimeout);
      loaderCard.style.display = "none";
      root.style.backgroundColor = "transparent";
      root.style.backdropFilter = "none";
      options.onOpen?.();
    } else if (type === "SEAMLESS_PAYMENT_SUCCESS" || type === "CASHFREE_SUCCESS") {
      cleanup();
      const resolvedOrderId = String(payload?.orderId || payload?.order_id || cleanOrderId);
      const paymentId = String(
        payload?.paymentId || payload?.cf_payment_id || `cf_${resolvedOrderId}`
      );
      options.onSuccess({
        gateway: "cashfree",
        orderId: resolvedOrderId,
        paymentId,
        cf_payment_id: paymentId,
        amount: (payload?.amount as string | number | undefined) ?? options.amountInr,
      });
    } else if (type === "SEAMLESS_PAYMENT_DISMISSED" || type === "CASHFREE_DISMISSED") {
      cleanup();
      options.onDismiss?.();
    } else if (
      type === "SEAMLESS_PAYMENT_FAILED" ||
      type === "SEAMLESS_PAYMENT_ERROR" ||
      type === "CASHFREE_FAILED" ||
      type === "CASHFREE_ERROR"
    ) {
      cleanup();
      options.onError?.(
        new Error(error || (payload?.error as string) || "Payment could not be completed.")
      );
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      cleanup();
      options.onDismiss?.();
    }
  };

  window.addEventListener("message", handleMessage);
  window.addEventListener("keydown", handleKeyDown);
  document.body.appendChild(root);
}
