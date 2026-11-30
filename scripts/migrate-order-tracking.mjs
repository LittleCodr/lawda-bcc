/**
 * Migration Script: Sync all existing Firestore orders with the new tracking system.
 * 
 * This script:
 * 1. Reads all orders from the root "orders" collection
 * 2. For each order with status "Paid", computes the new tracking phase
 * 3. Updates the order document with trackingPhase, trackingCourier, and clears AWB/trackingUrl
 * 4. Also updates the user's subcollection copy if userId is present
 *
 * Run with: node scripts/migrate-order-tracking.mjs
 */

import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, updateDoc, getDoc } from "firebase/firestore";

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

function computeStatus(phase) {
  switch (phase) {
    case "processing": return "Processing at Warehouse";
    case "shipped": return "Order Shipped";
    case "failed": return "Delivery Failed";
    default: return "Processing at Warehouse";
  }
}

async function migrate() {
  console.log("🚀 Starting order tracking migration...\n");

  const ordersRef = collection(db, "orders");
  const snapshot = await getDocs(ordersRef);

  console.log(`📦 Found ${snapshot.size} orders in root collection\n`);

  let updated = 0;
  let skipped = 0;
  let errors = 0;

  for (const orderDoc of snapshot.docs) {
    const data = orderDoc.data();
    const orderId = orderDoc.id;

    try {
      // Only process paid orders
      if (data.status !== "Paid" && data.status !== "pending_payment") {
        // If already has a known status that's not payment-related, skip
        if (!data.status || data.status === "pending_payment") {
          skipped++;
          continue;
        }
      }

      const createdAt = data.createdAt?.toDate
        ? data.createdAt.toDate()
        : new Date(data.createdAt || Date.now());

      const phase = computePhase(createdAt);
      const status = computeStatus(phase);

      const updatePayload = {
        trackingPhase: phase,
        trackingStatus: status,
        trackingCourier: phase === "processing" ? "Pending Assignment" : "Maruti Couriers",
        // Clear old tracking data
        trackingId: "",
        trackingUrl: "",
        courier: phase === "processing" ? "Pending Assignment" : "Maruti Couriers",
        awb: "",
      };

      // Update root order
      await updateDoc(doc(db, "orders", orderId), updatePayload);

      // Update user subcollection copy if userId exists
      const userId = data.userId;
      if (userId) {
        try {
          const userOrderRef = doc(db, "users", userId, "orders", orderId);
          const userOrderSnap = await getDoc(userOrderRef);
          if (userOrderSnap.exists()) {
            await updateDoc(userOrderRef, updatePayload);
          }
        } catch (userErr) {
          // User subcollection might not exist, that's ok
          console.log(`  ⚠️  Could not update user subcollection for ${orderId}: ${userErr.message}`);
        }
      }

      updated++;
      console.log(`✅ ${orderId} → ${status} (${phase}) | Created: ${createdAt.toLocaleDateString()}`);
    } catch (err) {
      errors++;
      console.error(`❌ ${orderId} → Error: ${err.message}`);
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
