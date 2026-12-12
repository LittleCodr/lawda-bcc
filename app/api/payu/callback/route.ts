import { NextResponse } from 'next/server';
import { db } from "@/lib/firebase";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { dispatchVerifiedOrderConfirmation } from "@/lib/payu-order-email";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const status = formData.get('status')?.toString() || '';
    const txnid = formData.get('txnid')?.toString() || '';
    const payuid = formData.get('mihpayid')?.toString() || '';
    const amount = formData.get('amount')?.toString() || '0';
    const mode = formData.get('mode')?.toString() || '';
    const bank_ref_num = formData.get('bank_ref_num')?.toString() || '';
    const firstname = formData.get('firstname')?.toString() || 'Customer';
    const email = formData.get('email')?.toString() || '';
    const phone = formData.get('phone')?.toString() || '';
    const productinfo = formData.get('productinfo')?.toString() || '';
    const error_Message = formData.get('error_Message')?.toString() || '';
    const udf1 = formData.get('udf1')?.toString() || '';
    const udf2 = formData.get('udf2')?.toString() || ''; // userId
    const udf3 = formData.get('udf3')?.toString() || ''; // plan
    const udf4 = formData.get('udf4')?.toString() || ''; // from/slug
    const isMyInternships = udf1 === "myinternships" || udf1 === "myinternships.online" || udf1.startsWith("myinternship");

    const baseOrderIdMatch = txnid.match(/(ORD-\d{13})/);
    const orderId = baseOrderIdMatch ? baseOrderIdMatch[1] : txnid;

    const isSarkarPerfumes = udf1 === 'sarkarperfumes';

    // Server-side payment capture to Firestore (skip external stores like sarkarperfumes)
    if (status === 'success' && orderId && !isSarkarPerfumes) {
      const paymentUpdate = {
        orderId,
        status: "Paid",
        paymentMethod: "payu",
        payuTxnId: txnid,
        mihpayid: payuid,
        bankRefNum: bank_ref_num,
        paymentMode: mode,
        amountPaid: Number(amount) || 1,
        paidAt: new Date(),
        updatedAt: new Date(),
      };

      try {
        // 1. Update root orders document
        await setDoc(doc(db, "orders", orderId), paymentUpdate, { merge: true });

        // 2. Also check if root order already had a userId
        let targetUserId = udf2;
        if (!targetUserId) {
          const rootSnap = await getDoc(doc(db, "orders", orderId));
          if (rootSnap.exists()) {
            targetUserId = rootSnap.data().userId || "";
          }
        }

        // 3. Update user orders subcollection if userId is known
        if (targetUserId) {
          await setDoc(doc(db, "users", targetUserId, "orders", orderId), paymentUpdate, { merge: true });
        }
      } catch (dbErr) {
        console.error("Error writing payment to Firestore in callback:", dbErr);
      }

      // 4. Telegram Notification
      if (!isSarkarPerfumes) {
      try {
        const isUnderneat = udf1 === "underneat" || udf1 === "underneatbykusha";
        const isNamoNarayana = udf1 === "namonarayanaghee";
        const isInternshipsHub = udf1 === "internshipshub" || udf1 === "internships-hub";
        const isMyInternships = udf1 === "myinternships" || udf1 === "myinternships.online" || udf1.startsWith("myinternship");
        const botToken = isUnderneat
          ? "9151093535:AAGH4WqU_QHGgLaKUvnn_-hFGG81dsQclAI"
          : isNamoNarayana
          ? "8816035157:AAHzskP8Jpbtxx0HrVYt-pYc6eviVyt54qs"
          : process.env.TELEGRAM_BOT_TOKEN || "8878473167:AAH0MBRxFDUc7qbged9fMlypBapGu4QBovk";
        const chatId = process.env.TELEGRAM_CHAT_ID || "5804733110";
        const brandTitle = isMyInternships
          ? "myinternships.online (PayU)"
          : isUnderneat
          ? "Underneat by Kusha"
          : isNamoNarayana
          ? "Namo Narayana A2 Ghee"
          : isInternshipsHub
          ? "InternshipsHub"
          : "Octopus Perfumes";
        const message = `✅ *New Order Paid (PayU Callback)*\n\n` +
          `*Brand:* ${brandTitle}\n` +
          `*Order ID:* \`${orderId}\`\n` +
          `*Amount:* ₹${amount}\n` +
          `*Payment ID:* \`${payuid}\`\n` +
          `*Mode:* ${mode} (${bank_ref_num})\n\n` +
          `*Customer Details:*\n` +
          `*Name:* ${firstname}\n` +
          `*Email:* ${email || 'N/A'}\n` +
          `*Phone:* ${phone || 'N/A'}\n\n` +
          `*Product:* ${productinfo}`;

        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
            parse_mode: "Markdown",
          }),
        });
      } catch (tgErr) {
        console.error("Telegram callback notification error:", tgErr);
      }

      // 5. Brevo Customer Email Confirmation (idempotent with Firestore email fallback)
      const isMyInternships = udf1 === "myinternships" || udf1 === "myinternships.online" || udf1.startsWith("myinternship");
      if (
        udf1 !== "underneat" &&
        udf1 !== "underneatbykusha" &&
        udf1 !== "namonarayanaghee" &&
        udf1 !== "internshipshub" &&
        udf1 !== "internships-hub" &&
        !isMyInternships
      ) {
        await dispatchVerifiedOrderConfirmation({
          orderId,
          payuEmail: email,
          payuName: firstname,
          amountPaid: amount,
          productInfo: productinfo,
          paymentMode: mode,
          transactionId: payuid || txnid,
          fallbackUserId: udf2,
        });
      }
      }
    }

    // In PayU callback, redirect to origin checkout success page with verified parameters
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'www.octopusperfume.in';
    const proto = req.headers.get('x-forwarded-proto') || 'https';
    const origin = `${proto}://${host}`;

    let redirectUrlStr = `${origin}/checkout/success`;
    if (udf1 === 'namonarayanaghee') {
      const isPrepay = txnid.toLowerCase().includes('prepay');
      if (isPrepay) {
        redirectUrlStr = 'https://www.namonarayanaghee.store/track-order';
      } else {
        redirectUrlStr = 'https://www.namonarayanaghee.store/checkout/success';
      }
    } else if (udf1 === 'underneat' || udf1 === 'underneatbykusha') {
      redirectUrlStr = 'https://underneatbykusha.in/order-success';
    } else if (udf1 === 'internshipshub' || udf1 === 'internships-hub') {
      redirectUrlStr = 'https://internshipshub.in/payment-success';
    } else if (udf1 === 'sarkarperfumes') {
      redirectUrlStr = status === 'success'
        ? 'https://sarkarperfumes.shop/checkout/success'
        : 'https://sarkarperfumes.shop/checkout/failure';
    } else if (udf1 === 'myinternships' || udf1 === 'myinternships.online' || udf1.startsWith('myinternship')) {
      redirectUrlStr = 'https://myinternships.online/thank-you';
    }
    const redirectUrl = new URL(redirectUrlStr);
    redirectUrl.searchParams.set('id', orderId);
    redirectUrl.searchParams.set('order_id', orderId);
    redirectUrl.searchParams.set('orderId', orderId);
    redirectUrl.searchParams.set('txnid', txnid);
    redirectUrl.searchParams.set('status', status);
    redirectUrl.searchParams.set('payuid', payuid);
    redirectUrl.searchParams.set('amount', amount);
    if (udf3) redirectUrl.searchParams.set('plan', udf3);
    if (udf4) redirectUrl.searchParams.set('from', udf4);
    if (txnid.toLowerCase().includes('prepay')) {
      redirectUrl.searchParams.set('upgradedPrepaid', 'true');
    }
    if (error_Message) {
      redirectUrl.searchParams.set('error', error_Message);
    }

    return NextResponse.redirect(redirectUrl.toString(), 302);
  } catch (error: unknown) {
    console.error('PayU callback error:', error);
    return NextResponse.json({ error: 'Failed to process callback' }, { status: 500 });
  }
}
