import React, { useState } from "react";
import CheckoutModal from "./CheckoutModal";
import { Sparkles } from "lucide-react";

interface CheckoutButtonProps {
  productId: string;
  priceUSD: number;
  email: string;
  planName: string;
  onSuccess: (txId: string, tier: string) => void;
  className?: string;
  children?: React.ReactNode;
  id?: string;
  defaultCountry?: string;
}

export default function CheckoutButton({
  productId,
  priceUSD,
  email,
  planName,
  onSuccess,
  className = "",
  children,
  id,
  defaultCountry = "United States",
}: CheckoutButtonProps) {
  const [showModal, setShowModal] = useState(false);

  // Fallback to environment variables if available
  const activeProductId = productId || "p_ltd_default";

  const handleSuccess = (transactionId: string) => {
    setShowModal(false);
    // Determine target tier name for webhook / persistence provisioning representation
    const targetTier = planName.toLowerCase().includes("pro") ? "Pro" : "Explorer";
    onSuccess(transactionId, targetTier);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className={`${className} cursor-pointer`}
        id={id || `checkout-btn-${activeProductId}`}
      >
        {children || (
          <span className="flex items-center justify-center gap-1.5">
            Purchase {planName} <Sparkles size={12} className="text-amber-300" />
          </span>
        )}
      </button>

      {showModal && (
        <CheckoutModal
          onClose={() => setShowModal(false)}
          onSuccess={handleSuccess}
          defaultEmail={email}
          defaultCountry={defaultCountry}
          priceUSD={priceUSD}
        />
      )}
    </>
  );
}
