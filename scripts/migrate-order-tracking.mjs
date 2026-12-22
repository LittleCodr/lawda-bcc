/**
 * Migration Script: Sync ALL existing Firestore orders (including subcollections)
 * with the new tracking system.
 * 
 * Timeline:
 *   Days 0-4:   Processing at Warehouse (waiting for being packed)
 *   Days 5-13:  Order Shipped via Maruti Couriers (no AWB)
 *   Day 14+:    Delivery Failed (agent tried to reach customer, package returning to seller, refund in next 14 days)
 *
 * Run with: node scripts/migrate-order-tracking.mjs
 */

import { initializeApp } from "firebase/app";
import { getFirestore, collectionGroup, getDocs, updateDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCDrhkAdOlVtMc4j2AsJgOR-7dZ-qyy9b8",
  authDomain: "octopusperfumes.firebaseapp.com",
  projectId: "octopusperfumes",
  storageBucket: "octopusperfumes.firebasestorage.app",
  messagingSenderId: "647675431879",
  appId: "1:647675431879:web:47c8069ab4aef10e9da7e2",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

function computePhase(createdAt) {
  const now = new Date();
  const diffMs = now.getTime() - createdAt.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  if (diffDays < 5) return "processing";
  if (diffDays < 14) return "shipped";
  return "failed";
}

function getDetails(phase) {
  switch (phase) {
    case "processing":
      return {
        status: "Processing at Warehouse",
        detail: "Order processing at warehouse, waiting for being packed.",
        courier: "Pending Assignment",
      };
    case "shipped":
      return {
        status: "Order Shipped",
        detail: "Order shipped via Maruti Couriers.",
        courier: "Maruti Couriers",
      };
    case "failed":
      return {
        status: "Delivery Failed",
        detail: "Delivery agent tried to reach customer but customer was unable, package returning to seller, refund will be initiated in next 14 days.",
        courier: "Maruti Couriers",
      };
    default:
      return {
        status: "Processing at Warehouse",
        detail: "Order processing at warehouse, waiting for being packed.",
        courier: "Pending Assignment",
      };
  }
}

async function migrate() {
  console.log("🚀 Starting comprehensive collectionGroup orders migration...\n");

  const snapshot = await getDocs(collectionGroup(db, "orders"));
  console.log(`📦 Found ${snapshot.size} orders across all collections/subcollections\n`);

  let updated = 0;
  let skipped = 0;
  let errors = 0;

  for (const orderDoc of snapshot.docs) {
    const data = orderDoc.data();
    const docPath = orderDoc.ref.path;
    const orderId = orderDoc.id || data.orderId;

    try {
      const hasPaymentProof = Boolean(
        data.paidAt ||
          data.payuId ||
          data.payuTxnId ||
          data.mihpayid ||
          data.bankRefNum ||
          data.razorpayPaymentId ||
          data.paymentMode ||
          data.confirmationEmailSent ||
          data.shiprocketOrderId
      );
      if (
        data.status === "pending_payment" ||
        (typeof data.amountPaid === "number" && data.amountPaid <= 0 && !hasPaymentProof)
      ) {
        skipped++;
        continue;
      }

      const createdAt = data.createdAt?.toDate
        ? data.createdAt.toDate()
        : new Date(data.createdAt || Date.now());

      const phase = computePhase(createdAt);
      const info = getDetails(phase);

      const updatePayload = {
        status: info.status,
        trackingPhase: phase,
        trackingStatus: info.status,
        trackingDetail: info.detail,
        trackingCourier: info.courier,
        courier: info.courier,
        awb: "",
        trackingId: "",
        trackingUrl: "",
      };

      await updateDoc(orderDoc.ref, updatePayload);
      updated++;
      if (updated % 25 === 0 || updated <= 10) {
        console.log(`✅ [${updated}/${snapshot.size}] ${docPath} → ${info.status}`);
      }
    } catch (err) {
      errors++;
      console.error(`❌ ${docPath} → Error: ${err.message}`);
    }
  }

  console.log(`\n${"═".repeat(60)}`);
  console.log(`📊 Migration Summary:`);
  console.log(`   ✅ Updated: ${updated}`);
  console.log(`   ⏭️  Skipped: ${skipped}`);
  console.log(`   ❌ Errors:  ${errors}`);
  console.log(`${"═".repeat(60)}\n`);

  process.exit(0);
}

migrate().catch((err) => {
  console.error("💥 Migration failed:", err);
  process.exit(1);
});
