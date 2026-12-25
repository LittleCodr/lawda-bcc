import { NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { doc, getDoc, updateDoc, collectionGroup, query, where, getDocs } from "firebase/firestore";
import { computeOrderTracking, type TrackingResult } from "@/lib/order-tracking";

function maskPhone(phone?: string) {
  if (!phone) return "";
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length >= 10) {
    return cleaned.slice(0, 2) + "******" + cleaned.slice(-2);
  }
  return "****";
}

function maskName(name?: string) {
  if (!name) return "Valued Patron";
  const parts = name.trim().split(" ");
  if (parts.length > 1) {
    return `${parts[0]} ${parts[parts.length - 1][0]}.`;
  }
  return parts[0];
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawQuery = (searchParams.get("q") || searchParams.get("orderId") || searchParams.get("awb") || "").trim();

    if (!rawQuery) {
      return NextResponse.json(
        { success: false, error: "Please enter an Order ID or AWB Tracking Number" },
        { status: 400 }
      );
    }

    const cleanQuery = rawQuery.toUpperCase();

    // Query Firestore root orders collection
    let orderDoc = await getDoc(doc(db, "orders", cleanQuery));
    if (!orderDoc.exists() && !cleanQuery.startsWith("ORD-")) {
      orderDoc = await getDoc(doc(db, "orders", `ORD-${cleanQuery}`));
    }

    // Fallback: search across user order subcollections
    if (!orderDoc.exists()) {
      try {
        const groupQ = query(
          collectionGroup(db, "orders"),
          where("orderId", "in", [cleanQuery, `ORD-${cleanQuery}`])
        );
        const groupSnap = await getDocs(groupQ);
        if (!groupSnap.empty) {
          orderDoc = groupSnap.docs[0] as any;
        }
      } catch (err) {
        console.warn("Subcollection order search error:", err);
      }
    }

    if (orderDoc.exists()) {
      const data = orderDoc.data() as any;
      const createdDateObj = data.createdAt?.toDate
        ? data.createdAt.toDate()
        : new Date(data.createdAt || Date.now());

      // Compute the tracking status based on days elapsed
      const tracking: TrackingResult = computeOrderTracking(createdDateObj);

      // Keep Firestore document synced when phase/status changes
      if (
        data.trackingPhase !== tracking.phase ||
        data.trackingStatus !== tracking.status ||
        data.trackingDetail !== tracking.statusDetail
      ) {
        updateDoc(orderDoc.ref, {
          status: tracking.status,
          trackingPhase: tracking.phase,
          trackingStatus: tracking.status,
          trackingDetail: tracking.statusDetail,
          trackingCourier: tracking.courier,
          courier: tracking.courier,
          awb: "",
          trackingUrl: "",
        }).catch((err) => console.warn("Track Firestore sync skipped:", err));
      }

      const shipping = data.shippingDetails || data.shipping || {};

      return NextResponse.json({
        success: true,
        order: {
          orderId: orderDoc.id,
          customerName: maskName(shipping.name || data.customerName),
          mobile: maskPhone(shipping.phone || data.customerPhone),
          city: shipping.city || "India",
          state: shipping.state || "",
          pincode: shipping.zip || shipping.pincode || "",
          items: Array.isArray(data.items)
            ? data.items.map((item: any) => ({
                title: item.title || item.name || "Signature Eau De Parfum",
                quantity: item.quantity || 1,
                price: item.price || 0,
                image: item.image,
              }))
            : [],
          total: Number(data.total || data.amountPaid || 0),
          paymentMethod: data.paymentMode || "Prepaid Online",
          createdAt: createdDateObj.toISOString(),
          courier: tracking.courier,
          awb: tracking.awb,
          status: tracking.status,
          statusDetail: tracking.statusDetail,
          stepIndex: tracking.stepIndex,
          phase: tracking.phase,
          edd: tracking.edd,
          trackingUrl: tracking.trackingUrl,
          refundNote: tracking.refundNote,
        },
      });
    }

    return NextResponse.json(
      {
        success: false,
        error: `No shipment found for reference "${rawQuery}". Please verify your Order ID (e.g. ORD-1793902511615) or contact our concierge desk at support@buyoctopusperfume.in.`,
      },
      { status: 404 }
    );
  } catch (error: any) {
    console.error("Tracking API Error:", error);
    return NextResponse.json(
      { success: false, error: "Unable to retrieve tracking details at this time" },
      { status: 500 }
    );
  }
}
