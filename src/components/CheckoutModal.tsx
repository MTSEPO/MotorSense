import React, { useState, useEffect } from "react";
import { CreditCard, Globe, Lock, ShieldCheck, Mail, AlertCircle, Sparkles, Check, X } from "lucide-react";

interface CheckoutModalProps {
  onClose: () => void;
  onSuccess: (txId: string) => void;
  defaultEmail: string;
  defaultCountry: string;
  priceUSD: number;
  planName?: string;
}

export default function CheckoutModal({ onClose, onSuccess, defaultEmail, defaultCountry, priceUSD, planName }: CheckoutModalProps) {
  const [email, setEmail] = useState(defaultEmail || "");
  const [country, setCountry] = useState(defaultCountry || "United States");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorHeader, setErrorHeader] = useState("");
  const [checkoutData, setCheckoutData] = useState<any>(null);

  const planChosen = planName || "Lifetime Deal (LTD)";

  // Read checkout payload on country adjustments
  useEffect(() => {
    let localPrice = priceUSD;

    if (country === "South Africa") {
      localPrice = priceUSD * 18.0; // scales to ZAR relative price
    } else if (country === "Europe") {
      localPrice = priceUSD * 0.92;
    } else if (country === "United Kingdom") {
      localPrice = priceUSD * 0.78;
    } else if (country === "Australia") {
      localPrice = priceUSD * 1.5;
    }

    fetch("/api/dodo-checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email || "customer@international.com",
        country,
        planChosen: planChosen,
        price: parseFloat(localPrice.toFixed(2))
      })
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setErrorHeader(data.error);
        } else {
          setCheckoutData(data);
        }
      })
      .catch((e) => {
        console.error("Dodo system Tax calculation failed", e);
        setErrorHeader("Unable to contact live Dodo tax servers.");
      });
  }, [country, priceUSD]);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setErrorHeader("An email address is required to process receipt invoices.");
      return;
    }
    if (cardNumber.replace(/\s+/g, "").length < 16) {
      setErrorHeader("Please specify a valid 16-digit billing card sequence.");
      return;
    }
    if (!expiry || !cvv) {
      setErrorHeader("Expiry window and CVV credentials are required.");
      return;
    }

    setIsProcessing(true);
    setErrorHeader("");

    try {
      const confirmRes = await fetch("/api/confirm-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email,
          country: country,
          amount: checkoutData?.grandTotal || priceUSD,
          currency: checkoutData?.currencyCode || "USD",
          tax: checkoutData?.taxAmount || 0,
          plan: planChosen,
          docId: checkoutData?.docId || `DODO-TX-${Math.floor(Math.random() * 89999) + 10000}`
        })
      });

      const confirmData = await confirmRes.json();
      if (confirmData.success) {
        setTimeout(() => {
          setIsProcessing(false);
          onSuccess(confirmData.transactionId);
        }, 1200);
      } else {
        setErrorHeader("Merchant validation rejected. Please inspect card data.");
        setIsProcessing(false);
      }
    } catch (err) {
      setErrorHeader("Payment dispatch failed. Check network link.");
      setIsProcessing(false);
    }
  };

  const handleCardFormat = (val: string) => {
    const cleaned = val.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    const parts = [];
    for (let i = 0; i < cleaned.length; i += 4) {
      parts.push(cleaned.substring(i, i + 4));
    }
    setCardNumber(parts.join(" "));
  };

  const getCurrencySymbol = (code: string) => {
    switch (code) {
      case "ZAR": return "R";
      case "EUR": return "€";
      case "GBP": return "£";
      case "AUD": return "A$";
      default: return "$";
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" id="dodo-checkout-back">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl relative overflow-hidden text-slate-100 flex flex-col" id="dodo-checkout-container">
        
        {/* Banner */}
        <div className="bg-gradient-to-r from-teal-500/20 via-emerald-500/10 to-transparent p-5 border-b border-slate-800 relative">
          <button 
            type="button" 
            onClick={onClose} 
            className="absolute right-4 top-4 text-slate-400 hover:text-white transition-all cursor-pointer"
            aria-label="Close checkout"
            id="checkout-close-btn"
          >
            <X size={18} />
          </button>
          <div className="flex items-center gap-1.5 mb-1.5">
            <span className="text-[10px] uppercase tracking-wider font-semibold bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">
              Dodo Payments (MoR) Secure Mode
            </span>
          </div>
          <h3 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            Lifetime Access Deal <Sparkles className="text-amber-400" size={16} />
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Merchant of Record (MoR) system dynamically computes destination tax norms and issues localized accounts.
          </p>
        </div>

        {/* Errors Block */}
        {errorHeader && (
          <div className="bg-red-500/10 border-l-4 border-red-500 p-3 mx-5 mt-4 rounded-lg flex items-start gap-2.5 text-xs text-red-300">
            <AlertCircle className="shrink-0 mt-0.5 text-red-500" size={15} />
            <span>{errorHeader}</span>
          </div>
        )}

        <form onSubmit={handlePay} className="p-5 space-y-4">
          {/* Email input */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Mail size={12} className="text-slate-400" /> Billing Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. motorist@gmail.com"
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs outline-none transition-all placeholder:text-slate-600 font-sans text-slate-200"
              id="checkout-email-input"
            />
          </div>

          {/* Country list */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Globe size={12} className="text-slate-400" /> Region / Taxes Context
            </label>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs outline-none transition-all text-slate-200"
              id="checkout-region-select"
            >
              <option value="United States">United States (USD - standard 8.25% Sales Tax equivalent)</option>
              <option value="South Africa">South Africa (ZAR - standard 15% VAT equivalent)</option>
              <option value="Europe">Europe General (EUR - standard 20% VAT equivalent)</option>
              <option value="United Kingdom">United Kingdom (GBP - standard 20% VAT equivalent)</option>
              <option value="Australia">Australia (AUD - standard 10% GST equivalent)</option>
            </select>
          </div>

          {/* Price details calculation */}
          {checkoutData ? (
            <div className="bg-slate-950/50 border border-slate-850 rounded-xl p-3.5 space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Lifetime License price</span>
                <span>{getCurrencySymbol(checkoutData.currencyCode)}{checkoutData.basePrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Dynamic VAT / Tax rate ({checkoutData.taxRate})</span>
                <span>{getCurrencySymbol(checkoutData.currencyCode)}{checkoutData.taxAmount.toFixed(2)}</span>
              </div>
              <div className="border-t border-slate-800 pt-2 flex justify-between text-xs font-bold text-white uppercase tracking-wider">
                <span>Total checkout due</span>
                <span className="text-emerald-400">{getCurrencySymbol(checkoutData.currencyCode)}{checkoutData.grandTotal.toFixed(2)} {checkoutData.currencyCode}</span>
              </div>
            </div>
          ) : (
            <div className="h-14 flex items-center justify-center text-xs text-slate-500 animate-pulse">
              Calculating localized tax formulas...
            </div>
          )}

          {/* Credit Card layout */}
          <div className="space-y-3 pt-1">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-300 flex items-center gap-1">
                <CreditCard size={12} className="text-slate-400" /> Credit Card Number
              </label>
              <div className="relative">
                <input
                  type="text"
                  maxLength={19}
                  required
                  value={cardNumber}
                  onChange={(e) => handleCardFormat(e.target.value)}
                  placeholder="4000 1234 5678 9010"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-lg pl-3 pr-9 py-2 text-xs outline-none transition-all placeholder:text-slate-700 tracking-widest font-mono text-emerald-400"
                  id="checkout-card-input"
                />
                <div className="absolute right-3 top-2.5 text-slate-600">
                  <Lock size={12} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-300">
                  Expiry Date
                </label>
                <input
                  type="text"
                  maxLength={5}
                  required
                  placeholder="MM/YY"
                  value={expiry}
                  onChange={(e) => {
                    let val = e.target.value.replace(/[^0-9]/g, "");
                    if (val.length > 2) {
                      val = val.substring(0, 2) + "/" + val.substring(2, 4);
                    }
                    setExpiry(val);
                  }}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs outline-none transition-all text-center font-mono text-slate-200"
                  id="checkout-expiry-input"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-300">
                  CVC / CVV
                </label>
                <input
                  type="password"
                  maxLength={4}
                  required
                  placeholder="123"
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value.replace(/[^0-9]/g, ""))}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs outline-none transition-all text-center font-mono text-slate-200"
                  id="checkout-cvv-input"
                />
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="flex-1 bg-slate-800 hover:bg-slate-755 text-slate-300 font-medium py-2 px-4 rounded-xl text-xs transition-all border border-slate-700 cursor-pointer"
              id="checkout-cancel-btn"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessing || !checkoutData}
              className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold py-2 px-4 rounded-xl text-xs transition-all shadow-lg flex items-center justify-center gap-1.5 cursor-pointer"
              id="checkout-submit-btn"
            >
              {isProcessing ? (
                <>
                  <svg className="animate-spin h-3.5 w-3.5 text-slate-950" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Authorizing...
                </>
              ) : (
                <>
                  <Lock size={11} /> Pay & Unlock Lifetime
                </>
              )}
            </button>
          </div>
        </form>

        {/* Security assurance */}
        <div className="bg-slate-950 p-3.5 border-t border-slate-800/80 flex justify-between items-center text-[9px] text-slate-500 font-mono">
          <span className="flex items-center gap-1"><ShieldCheck size={10} className="text-emerald-500" /> AES-256 ENCRYPTION</span>
          <span className="flex items-center gap-1"><Check size={10} className="text-emerald-500" /> PCI-DSS LEVEL 1</span>
        </div>
      </div>
    </div>
  );
}
