import { NextApiRequest, NextApiResponse } from "next";
import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

// Initialize Firebase Admin SDK for serverless functions (re-uses existing instances if alive)
if (getApps().length === 0) {
  initializeApp();
}

const db = getFirestore();

/**
 * Serverless webhook handler for Dodo Payments.
 * Maps incoming order completed payloads to the enterprise Firestore database.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { event, data } = req.body;

  if (!event) {
    return res.status(400).json({ error: "Missing webhook routing event." });
  }

  if (event !== "order.completed") {
    return res.status(200).json({ received: true, status: "ignored_non_completed_event" });
  }

  // Parse email and plan type from nested Dodo structure
  const email = (
    data?.customer?.email || 
    data?.email || 
    req.body.email || 
    "tsepomothibeditimothymotsatse@gmail.com"
  ).trim().toLowerCase();

  const rawProductName = String(
    data?.product?.name || 
    data?.plan || 
    req.body.plan || 
    "Explorer"
  );

  let tier: "Explorer" | "Pro" = "Explorer";
  let allowance = 15;

  if (rawProductName.toLowerCase().includes("pro")) {
    tier = "Pro";
    allowance = 75;
  }

  try {
    const userRef = db.collection("users").doc(email);

    // Synchronize subscription tier atomically using a database transaction
    await db.runTransaction(async (transaction) => {
      const userDoc = await transaction.get(userRef);
      if (!userDoc.exists) {
        transaction.set(userRef, {
          email,
          billing_tier: tier,
          scan_allowance_monthly: allowance,
          scans_used_this_month: 0,
          subscription_anniversary_date: new Date().toISOString()
        });
      } else {
        transaction.update(userRef, {
          billing_tier: tier,
          scan_allowance_monthly: allowance,
          scans_used_this_month: 0, // Reset usage counter on renewal/upgrade
          subscription_anniversary_date: new Date().toISOString()
        });
      }
    });

    return res.status(200).json({
      success: true,
      message: `Account ${email} successfully upgraded to ${tier} tier. Monthly allowance set to ${allowance} scans inside Firestore document database.`,
      recipient: email
    });
  } catch (error: any) {
    console.error("Firebase admin transaction webhook synchronization error:", error);
    return res.status(500).json({
      error: "Internal Server Webhook Sync Error",
      details: error.message || String(error)
    });
  }
}
