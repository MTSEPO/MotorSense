import { Request, Response } from "express";

/**
 * DATABASE ARCHITECTURE BLUEPRINT SCHEMA (Firestore Collection Reference)
 * 
 * Collection: 'license_keys'
 * Document: Unique Key String (e.g. 'APPSUMO-EXPLORER-12345')
 * {
 *   key: string,
 *   platform: "AppSumo" | "Whop",
 *   tier_type: "Explorer" | "Pro",
 *   is_redeemed: boolean,
 *   redeemed_by_email: string | null
 * }
 */

// Simulated Server database context for atomic consistency checks
interface LicenseKeyDoc {
  key: string;
  platform: "AppSumo" | "Whop";
  tier_type: "Explorer" | "Pro";
  is_redeemed: boolean;
  redeemed_by_email: string | null;
}

// Global static seeds for universal redemption tester flow
export const SEEDED_LICENSE_KEYS: Record<string, LicenseKeyDoc> = {
  "APPSUMO-EXPLORER-12345": {
    key: "APPSUMO-EXPLORER-12345",
    platform: "AppSumo",
    tier_type: "Explorer",
    is_redeemed: false,
    redeemed_by_email: null
  },
  "APPSUMO-PRO-67890": {
    key: "APPSUMO-PRO-67890",
    platform: "AppSumo",
    tier_type: "Pro",
    is_redeemed: false,
    redeemed_by_email: null
  },
  "WHOP-EXPLORER-99999": {
    key: "WHOP-EXPLORER-99999",
    platform: "Whop",
    tier_type: "Explorer",
    is_redeemed: false,
    redeemed_by_email: null
  },
  "WHOP-PRO-88888": {
    key: "WHOP-PRO-88888",
    platform: "WHOP-PRO-88888",
    platform: "Whop",
    tier_type: "Pro",
    is_redeemed: false,
    redeemed_by_email: null
  }
};

/**
 * Handle atomic redemption of license keys from Whop or AppSumo
 * Ensures no double-redemption via transaction safety protocols.
 */
export async function redeemLicenseKeyHandler(
  userEmail: string,
  licenseCode: string,
  // Context updating callbacks for in-memory sync
  getSubscription: (email: string) => any,
  saveSubscription: (email: string, sub: any) => void,
  addTelemetryLog: (event: string, module: string, intensity: string, desc: string) => void,
  addAuditLog: (user: string, action: string, target: string, details: string) => void
) {
  const codeNormalized = licenseCode.trim().toUpperCase();
  const emailNormalized = userEmail.trim().toLowerCase();

  if (!codeNormalized) {
    throw new Error("Activation license key code is required.");
  }
  if (!emailNormalized) {
    throw new Error("Active user validation email is required.");
  }

  // --- ATOMIC TRANSACTION PROTOCOL SIMULATION ---
  // In a real cloud setup, we would wrap this in a Firestore transaction:
  // db.runTransaction(async (transaction) => { ... })
  
  const keyDoc = SEEDED_LICENSE_KEYS[codeNormalized];

  if (!keyDoc) {
    throw new Error("Invalid license activation key. Please verify the code and try again.");
  }

  if (keyDoc.is_redeemed) {
    throw new Error(
      `This code is already redeemed by ${keyDoc.redeemed_by_email || "another customer"} and cannot be double-redeemed.`
    );
  }

  // Perform atomic assignment
  keyDoc.is_redeemed = true;
  keyDoc.redeemed_by_email = emailNormalized;

  // Retrieve the user profile or build a new one
  const sub = getSubscription(emailNormalized);
  
  // Update subscription specs
  sub.billing_tier = keyDoc.tier_type === "Pro" ? "Pro" : "Explorer";
  sub.scan_allowance_monthly = keyDoc.tier_type === "Pro" ? 75 : 15;
  sub.scans_used_this_month = 0; // Fresh reset on redemption
  sub.subscription_anniversary_date = new Date().toISOString();

  saveSubscription(emailNormalized, sub);

  // Log audit records for compliance traces
  addTelemetryLog(
    "Code Activated",
    "MONETIZATION",
    "success",
    `Atomic checkout authorization: ${emailNormalized} redeemed key ${codeNormalized} (${keyDoc.platform} - ${sub.billing_tier} Tier).`
  );

  addAuditLog(
    emailNormalized,
    "Redeem License Key",
    `${keyDoc.platform} -> ${sub.billing_tier}`,
    `Successfully authorized permanent lifetime access tier set to ${sub.scan_allowance_monthly} scans/mo.`
  );

  return {
    success: true,
    platform: keyDoc.platform,
    unlockedTier: sub.billing_tier,
    scan_allowance_monthly: sub.scan_allowance_monthly,
    message: `Congratulations! Your brand new ${keyDoc.platform} license has been validated. Dynamic monthly limit set to ${sub.scan_allowance_monthly} scans.`
  };
}
