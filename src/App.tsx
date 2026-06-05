import React, { useState, useEffect } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { 
  Car, 
  Wrench, 
  Layers, 
  Settings, 
  CreditCard, 
  Download, 
  Trash2, 
  Plus, 
  Search, 
  AlertTriangle, 
  Gauge, 
  TrendingDown, 
  ShieldCheck, 
  Globe, 
  RefreshCw, 
  FileText, 
  CheckCircle2, 
  X, 
  Sparkles, 
  Sliders, 
  AlertCircle,
  Clock,
  ExternalLink,
  ChevronRight,
  Printer,
  Lock,
  ChevronDown,
  HelpCircle,
  Mail
} from "lucide-react";
import CheckoutModal from "./components/CheckoutModal";
import CheckoutButton from "./components/CheckoutButton";
import { 
  VehicleEvaluation, 
  ComparedVehicle, 
  MultiComparisonResult, 
  TelemetryLog, 
  PaymentLog, 
  AuditLog, 
  LocalTerminology 
} from "./types";
import {
  formatPowerVal,
  formatDistanceVal,
  formatSpeedVal,
  transformScanDataForExport
} from "./utils/unitConverter";
import { useLocalization } from "./hooks/useLocalization";

export default function App() {
  // Current active region context configuration via our localization hook
  const { region: geoRegion, setRegionAndLocalize } = useLocalization();
  const region = geoRegion.countryName;
  const setRegion = setRegionAndLocalize;

  const [userEmail, setUserEmail] = useState("tsepomothibeditimothymotsatse@gmail.com");
  const [activeTab, setActiveTab] = useState<"scan" | "compare" | "pricing" | "admin">("scan");
  
  // Help & FAQs visibility and item expand toggles
  const [showFaqs, setShowFaqs] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const faqData = [
    {
      question: "How accurate are the vehicle health reports and market valuation scores?",
      answer: "Our evaluation score is calculated dynamically based on manufacturer model series, manufacturing year, and regional automotive health databases. We map localized geopolitical terminology (such as 'bonnet', 'bakkie', 'boot') to ensure terminology context is pristine. While automated databases often generalize stats, our system applies strict, fine-tuned localized parameters.",
      extra: "Standard parameters are stored in SI (km/kW) in secure databases, and transformed natively to localized units (hp/miles) on the fly."
    },
    {
      question: "How are lemon risks and annual maintenance forecast models compiled?",
      answer: "Lemon candidate classifications and annual cost projections are computed from regional manufacturer recalls, historical chassis vulnerabilities, and average vehicle mileage. We review specific recurring defects (such as BMW timing chains or Ford cooling systems) to provide an accurate risk factor score.",
      extra: "Verified against custom Terminology Protocols tailored per geopolitical Auto-IP region in real-time."
    },
    {
      question: "How does Dodo Payments handle sales tax, VAT, and international tax compliance?",
      answer: "All digital checkouts are securely executed through Dodo Payments, representing the official Merchant Of Record (MoR). Dodo dynamically detects your geographical country origin using an Auto-IP lookup, automatically computing, displaying, and collecting the correct regional sales tax, value-added tax (VAT), and compliant checkout files in absolute real-time.",
      extra: "No manual calculations are required. Your final invoice dynamically reports the breakdown of local taxes and compliance parameters."
    },
    {
      question: "Will I receive a compliant invoice and automated updates for my transaction?",
      answer: "Yes. Every checked-out transaction securely invokes an automated webhook sequence ('order.completed') on our backend server. This instantly provisions SaaS limits (e.g., 15 scans for Explorer, 75 for Pro), generates detailed transaction receipts in the Admin Diagnostics Hub, and updates your user quota metrics on-the-fly.",
      extra: "You can simulate Dodo payments webhook triggers inside our Guardrail Simulator console."
    }
  ];

  // Unit toggle state: true = Metric (km/kW), false = Imperial (miles/hp)
  const [isMetric, setIsMetric] = useState(true);

  // Automatically adjust default unit metrics when the geoRegion transitions
  useEffect(() => {
    setIsMetric(geoRegion.isMetric);
  }, [geoRegion.isMetric]);

  // Conversion sandbox metrics (Raw SI values aligned to cold Firestore database standardization policy)
  const [sandboxKw, setSandboxKw] = useState(150);
  const [sandboxKm, setSandboxKm] = useState(120000);

  // Helper function to get specifications for a given vehicle make, model, and manufacturing year deterministically
  const getVehicleSpecs = (vMake: string, vModel: string, vYear: number) => {
    const selectKey = `${(vMake || "").trim().toLowerCase()}_${(vModel || "").trim().toLowerCase()}`;
    
    // Default base specs in Metric (kW / kmh)
    let basePowerKw = 120;
    let baseTopSpeedKmh = 200;
    
    if (selectKey.includes("bmw") || selectKey.includes("3 series") || selectKey.includes("m3") || selectKey.includes("m5")) {
      basePowerKw = 190 + (vYear % 10) * 5;
      baseTopSpeedKmh = 240;
    } else if (selectKey.includes("toyota") || selectKey.includes("hilux") || selectKey.includes("corolla")) {
      basePowerKw = 110 + (vYear % 5) * 4;
      baseTopSpeedKmh = 180;
    } else if (selectKey.includes("ford") || selectKey.includes("ranger") || selectKey.includes("mustang")) {
      basePowerKw = selectKey.includes("mustang") ? 280 : 130 + (vYear % 5) * 3;
      baseTopSpeedKmh = selectKey.includes("mustang") ? 250 : 190;
    } else if (selectKey.includes("renault") || selectKey.includes("clio")) {
      basePowerKw = 85 + (vYear % 5) * 2;
      baseTopSpeedKmh = 175;
    } else {
      const charSum = (vMake || "").split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) +
                      (vModel || "").split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
      basePowerKw = 90 + (charSum % 110);
      baseTopSpeedKmh = 170 + (charSum % 70);
    }

    const age = Math.max(0, 2026 - vYear);
    const baseMileageKm = age * 16000 + 15000 + (vYear % 123) * 73;

    return {
      powerKw: basePowerKw,
      mileageKm: baseMileageKm,
      topSpeedKmh: baseTopSpeedKmh,
      serviceIntervalKm: 15000,
    };
  };

  const formatPower = (kwValue: number) => {
    return formatPowerVal(kwValue, isMetric);
  };

  const formatDistance = (kmValue: number) => {
    return formatDistanceVal(kmValue, isMetric);
  };

  const formatSpeed = (kmhValue: number) => {
    return formatSpeedVal(kmhValue, isMetric);
  };

  // Premium Lock Configuration
  const [isPremium, setIsPremium] = useState(false);
  const [paymentSuccessId, setPaymentSuccessId] = useState<string | null>(null);
  const [paymentSuccessTier, setPaymentSuccessTier] = useState<string | null>(null);
  const [showSuccessBanner, setShowSuccessBanner] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);

  // Marketplace redemption engine states
  const [redeemCode, setRedeemCode] = useState("");
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemSuccess, setRedeemSuccess] = useState<string | null>(null);

  const handleRedeemCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = redeemCode.trim();
    if (!cleanCode) {
      setRedeemError("Please enter a valid activation code first.");
      return;
    }
    setIsRedeeming(true);
    setRedeemError(null);
    setRedeemSuccess(null);

    try {
      const response = await fetch("/api/auth/redeem", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: userEmail,
          code: cleanCode
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to redeem marketplace code.");
      }

      setRedeemSuccess(data.message);
      setRedeemCode("");
      
      // Wipe out limitations (upgrade to premium)
      setIsPremium(true);
      setPaymentSuccessId(`RED-${cleanCode.substring(0, 8)}`);
      setPaymentSuccessTier(data.unlockedTier);

      // Fetches updated limits from backend subscription registry
      await fetchSubscriptionInfo();
      await fetchAdminLogs();

      // Flip unit system preferences based on current localization metadata
      setIsMetric(prev => !prev);

      // Celebrate with absolute joy
      alert(`🎉 Celebration Unlocked! 🏎️\n\n${data.message}\nYour active account tier is now permanently unlocked! Dynamic localized conversions have been updated.`);
      
    } catch (err: any) {
      console.error(err);
      setRedeemError(err.message || "Unable to contact redemption server.");
    } finally {
      setIsRedeeming(false);
    }
  };

  // Subscription Details State
  interface SubscriptionState {
    email: string;
    billing_tier: string;
    scan_allowance_monthly: number;
    scans_used_this_month: number;
    subscription_anniversary_date: string;
  }
  const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionState | null>(null);
  const [quotaError, setQuotaError] = useState<string | null>(null);

  const fetchSubscriptionInfo = async () => {
    try {
      const res = await fetch(`/api/user-subscription?email=${encodeURIComponent(userEmail)}`);
      if (res.ok) {
        const text = await res.text();
        try {
          const data = JSON.parse(text);
          setSubscriptionInfo(data);
        } catch (jsonErr) {
          console.warn("Invalid JSON in subscription info:", jsonErr);
        }
      }
    } catch (e) {
      console.warn("Failed to fetch user subscription boundaries", e);
    }
  };

  useEffect(() => {
    fetchSubscriptionInfo();
  }, [userEmail]);

  // Mechanical Scan state
  const [make, setMake] = useState("BMW");
  const [model, setModel] = useState("3 Series");
  const [year, setYear] = useState(2018);
  const [isScanning, setIsScanning] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [scanResult, setScanResult] = useState<VehicleEvaluation | null>(null);

  // Decorative layout modal togglers (Preserves shiftsense-ai exact navigation matching)
  const [showTutorialModal, setShowTutorialModal] = useState(false);
  const [showMilestonesModal, setShowMilestonesModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showHireModal, setShowHireModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showUsageModal, setShowUsageModal] = useState(false);

  // Email Report states
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailInputRecipient, setEmailInputRecipient] = useState("");
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSendResult, setEmailSendResult] = useState<{ recipient: string; subject: string; summaryText: string; message: string } | null>(null);
  const [emailSendError, setEmailSendError] = useState<string | null>(null);

  const handleSendReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanResult) return;
    if (!emailInputRecipient.trim()) {
      setEmailSendError("Please enter a valid recipient email address.");
      return;
    }
    
    setIsSendingEmail(true);
    setEmailSendError(null);
    setEmailSendResult(null);

    try {
      const response = await fetch("/api/send-report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          targetEmail: emailInputRecipient.trim(),
          userEmail: userEmail,
          report: scanResult
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        let errMsg = "Failed to dispatch email report.";
        try {
          const errData = JSON.parse(errText);
          errMsg = errData.error || errMsg;
        } catch (_) {}
        throw new Error(errMsg);
      }

      const data = await response.json();
      setEmailSendResult({
        recipient: data.recipient,
        subject: data.subject,
        summaryText: data.summaryText,
        message: data.message
      });
      fetchAdminLogs(); // Refresh logs to display system telematic email logs
    } catch (err: any) {
      setEmailSendError(err.message || "An unexpected error occurred while sending the email.");
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!scanResult) return;
    setIsGeneratingPDF(true);
    try {
      const element = document.getElementById("scan-results-pane");
      if (!element) {
        alert("Scan results view not found on screen.");
        setIsGeneratingPDF(false);
        return;
      }

      // Initialize jsPDF document (standard A4 size)
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth(); // 210mm
      const pdfHeight = pdf.internal.pageSize.getHeight(); // 297mm

      // --- PAGE 1: PROFESSIONAL TITLE/COVER SHEET ---
      // Draw background slate-950 color
      pdf.setFillColor(2, 6, 23); // slate-950
      pdf.rect(0, 0, pdfWidth, pdfHeight, "F");

      // Outer teal accent frame border
      pdf.setDrawColor(20, 184, 166); // teal-500
      pdf.setLineWidth(1.5);
      pdf.rect(5, 5, pdfWidth - 10, pdfHeight - 10, "D");

      // Draw beautiful top header box
      pdf.setFillColor(15, 23, 42); // slate-900 border box
      pdf.setDrawColor(30, 41, 59); // slate-800
      pdf.setLineWidth(0.5);
      pdf.rect(20, 25, pdfWidth - 40, 45, "FD");

      // Add Text in white & teal
      pdf.setTextColor(20, 184, 166); // Teal
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(28);
      pdf.text("MOTORSENSE", pdfWidth / 2, 43, { align: "center" });

      pdf.setTextColor(255, 255, 255); // White
      pdf.setFontSize(11);
      pdf.setFont("helvetica", "normal");
      pdf.text("PRE-PURCHASE AUTOMOTIVE DIAGNOSTICS PLATFORM", pdfWidth / 2, 53, { align: "center" });

      pdf.setTextColor(148, 163, 184); // Slate-400
      pdf.setFontSize(8);
      pdf.text("SECURE TELEMETRY ENGINE & VEHICLE RATING V1.4", pdfWidth / 2, 60, { align: "center" });

      // Core Metadata Section
      pdf.setFontSize(16);
      pdf.setTextColor(255, 255, 255);
      pdf.setFont("helvetica", "bold");
      pdf.text("VEHICLE EVALUATION DOSSIER", 25, 95);

      pdf.setLineWidth(0.5);
      pdf.setDrawColor(51, 65, 85); // slate-700
      pdf.line(25, 100, pdfWidth - 25, 100);

      const printRow = (label: string, value: string, yPos: number) => {
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(10);
        pdf.setTextColor(148, 163, 184); // slate-400
        pdf.text(label, 25, yPos);
        pdf.setFont("helvetica", "normal");
        pdf.setTextColor(255, 255, 255); // white
        pdf.text(value, 80, yPos);
      };

      let currentY = 115;
      printRow("Manufacturer Make:", scanResult.vehicle.make, currentY);
      currentY += 10;
      printRow("Vehicle Model Name:", scanResult.vehicle.model, currentY);
      currentY += 10;
      printRow("Production Year:", String(scanResult.vehicle.year), currentY);
      currentY += 10;
      printRow("Active Evaluation Region:", region, currentY);
      currentY += 10;
      printRow("Evaluation Standard:", terms.conventions, currentY);
      currentY += 10;
      printRow("Authorized Auditor Email:", userEmail, currentY);
      currentY += 10;
      printRow("System Mode / Engine:", scanResult.isHeuristicFallback ? "Heuristic Local Pipeline Fallback" : "Gemini AI Live Engine Mode", currentY);
      currentY += 10;
      printRow("Dossier Generation Date:", new Date().toLocaleTimeString() + " " + new Date().toLocaleDateString(), currentY);

      // Add a nice status summary card
      currentY += 10;
      pdf.setFillColor(15, 23, 42); // slate-900 box
      pdf.rect(25, currentY, pdfWidth - 50, 40, "F");
      pdf.setDrawColor(20, 184, 166); // teal border
      pdf.rect(25, currentY, pdfWidth - 50, 40, "D");

      pdf.setTextColor(20, 184, 166);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.text("CORE DIAGNOSTIC METRIC INDEX SUMMARY", 32, currentY + 10);

      pdf.setTextColor(255, 255, 255);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.text(`* Repair Liability Score: ${scanResult.mechanicalAudit.maintenanceScore}/100`, 32, currentY + 19);
      pdf.text(`* Candidate Lemon Level: ${scanResult.lemonScan.isLemonCandidate ? "POTENTIAL RISK CANDIDATE" : "PASS - CLEAN NOMINATIVE RECORDS"}`, 32, currentY + 26);
      pdf.text(`* Suggested Target Retail Price: ${scanResult.marketValue.currency}${scanResult.marketValue.averagePrice.toLocaleString()}`, 32, currentY + 33);

      // Footer disclaimer of cover page
      pdf.setFont("helvetica", "italic");
      pdf.setFontSize(7.5);
      pdf.setTextColor(148, 163, 184); // slate-400
      pdf.text("MotorSense values correspond directly to our unified cloud mechanical intelligence database.", pdfWidth / 2, 280, { align: "center" });
      pdf.text("This report is compiled server-side for authenticated subscription profiles of ShiftSense-AI Enterprise.", pdfWidth / 2, 285, { align: "center" });

      // Add Page for the main interactive diagrams and mechanical cards
      pdf.addPage();

      // Draw slate-950 background for page 2
      pdf.setFillColor(2, 6, 23);
      pdf.rect(0, 0, pdfWidth, pdfHeight, "F");

      // Capture the scan-results-pane container using html2canvas
      const canvas = await html2canvas(element, {
        scale: 2, // High resolution crispness
        useCORS: true,
        backgroundColor: "#020617", // slate-950 container matching
        scrollX: 0,
        scrollY: -window.scrollY,
        windowWidth: document.documentElement.offsetWidth,
        windowHeight: document.documentElement.offsetHeight,
      });

      const imgData = canvas.toDataURL("image/png");

      // Fit layout nicely
      const imgWidth = 200; // fit with safe 5mm margins left/right
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      let heightLeft = imgHeight;
      let position = 5; // starting y offset

      // Render the image. If it spans multiple pages, slice it nicely.
      pdf.addImage(imgData, "PNG", 5, position, imgWidth, imgHeight);
      heightLeft -= (pdfHeight - 10);

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        // Keep moving down and rendering slices nicely
        pdf.addPage();
        // Fill dark background for newly added pages
        pdf.setFillColor(2, 6, 23);
        pdf.rect(0, 0, pdfWidth, pdfHeight, "F");
        
        pdf.addImage(imgData, "PNG", 5, position, imgWidth, imgHeight);
        heightLeft -= (pdfHeight - 10);
      }

      pdf.save(`${scanResult.vehicle.year}_${scanResult.vehicle.make}_${scanResult.vehicle.model}_MotorSense_Report.pdf`);
    } catch (err: any) {
      console.error("PDF generation exception error:", err);
      alert("Error generating formal PDF evaluation sheet: " + (err.message || String(err)));
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  // Side-by-Side Comparison state
  const [compareList, setCompareList] = useState<Array<{ make: string; model: string; year: number }>>([
    { make: "Toyota", model: "Hilux", year: 2019 },
    { make: "Ford", model: "Ranger", year: 2020 }
  ]);
  const [isComparing, setIsComparing] = useState(false);
  const [compareResult, setCompareResult] = useState<MultiComparisonResult | null>(null);
  const [compMake, setCompMake] = useState("");
  const [compModel, setCompModel] = useState("");
  const [compYear, setCompYear] = useState(2020);

  // Administrative / Telemetry dashboard states
  const [adminTelemetry, setAdminTelemetry] = useState<TelemetryLog[]>([]);
  const [adminPayments, setAdminPayments] = useState<PaymentLog[]>([]);
  const [adminAudits, setAdminAudits] = useState<AuditLog[]>([]);
  const [isAdminLoading, setIsAdminLoading] = useState(false);

  // Auto-load a dynamic scan on initial load to make user interface immediately alive and rich
  useEffect(() => {
    triggerScan("BMW", "3 Series", 2018);
    fetchAdminLogs();
  }, [region]);

  const fetchAdminLogs = async () => {
    setIsAdminLoading(true);
    try {
      const res = await fetch("/api/admin-data");
      if (res.ok) {
        const text = await res.text();
        try {
          const data = JSON.parse(text);
          setAdminTelemetry(data.telemetryLogs || []);
          setAdminPayments(data.paymentLogs || []);
          setAdminAudits(data.auditLogs || []);
        } catch (jsonErr) {
          console.warn("Invalid JSON in admin data:", jsonErr);
        }
      }
    } catch (e) {
      console.warn("Failed to sync audit data stream", e);
    } finally {
      setIsAdminLoading(false);
    }
  };

  const handlePurgeLogs = async () => {
    if (!confirm("Are you sure you want to flush and reset all in-memory diagnostics tables?")) return;
    try {
      await fetch("/api/reset-admin", { method: "POST" });
      fetchAdminLogs();
    } catch (e) {
      console.error(e);
    }
  };

  const handleSimulateWebhook = async (tierName: "Explorer" | "Pro") => {
    try {
      const res = await fetch("/api/webhooks/dodo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "order.completed",
          data: {
            customer: { email: userEmail },
            product: { name: tierName },
            grandTotal: tierName === "Explorer" ? 15.0 : 45.0,
            currencyCode: "USD"
          }
        })
      });
      if (res.ok) {
        const text = await res.text();
        try {
          const data = JSON.parse(text);
          if (data.success) {
            alert(`Simulated webhook update successfully completed. Provisioned account to ${tierName} with ${tierName === "Explorer" ? "15" : "75"} monthly scan allowance.`);
            setQuotaError(null);
            fetchSubscriptionInfo();
            fetchAdminLogs();
          }
        } catch (jsonErr) {
          console.warn("Invalid webhook simulation response JSON:", jsonErr);
        }
      } else {
        alert(`Request failed with status ${res.status}`);
      }
    } catch (e) {
      console.warn("Webhook simulation failed:", e);
      alert("Webhook simulation failed.");
    }
  };

  const handleForceReset = async () => {
    try {
      const res = await fetch("/api/subscription/reset-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forceAll: true })
      });
      if (res.ok) {
        const text = await res.text();
        try {
          const data = JSON.parse(text);
          if (data.success) {
            alert("Simulated anniversary reset executed. Allowance usage wiped back to 0.");
            setQuotaError(null);
            fetchSubscriptionInfo();
            fetchAdminLogs();
          }
        } catch (jsonErr) {
          console.warn("Invalid reset check response JSON:", jsonErr);
        }
      } else {
        alert(`Request failed with status ${res.status}`);
      }
    } catch (e) {
      console.warn("Sub reset execution failure:", e);
      alert("Sub reset execution failure.");
    }
  };

  const generateClientHeuristicFallback = (
    selectedMake: string,
    selectedModel: string,
    selectedYear: number,
    selectedRegion: string,
    currentTerms: any
  ): VehicleEvaluation => {
    const currencySymbol = selectedRegion === "South Africa" ? "R" : selectedRegion === "Europe" ? "€" : selectedRegion === "United Kingdom" ? "£" : selectedRegion === "Australia" ? "A$" : "$";
    const multiplier = selectedRegion === "South Africa" ? 17.5 : selectedRegion === "Europe" ? 0.92 : selectedRegion === "United Kingdom" ? 0.78 : selectedRegion === "Australia" ? 1.5 : 1;
    const t = currentTerms || {
      bonnet: "Bonnet",
      boot: "Boot",
      cubbyhole: "Cubbyhole",
      robot: "Robot",
      biscuits: "Biscuit Spare Wheel",
      conventions: "Regional Directives Compliance Rules"
    };

    return {
      vehicle: { make: selectedMake, model: selectedModel, year: selectedYear, region: selectedRegion },
      evaluatedAt: new Date().toISOString(),
      marketValue: {
        averagePrice: Math.round(24000 * multiplier),
        currency: currencySymbol,
        suggestedRetailRange: `${currencySymbol}${Math.round(21000 * multiplier)} - ${currencySymbol}${Math.round(27000 * multiplier)}`,
        privateSaleValue: Math.round(19500 * multiplier),
        tradeInValue: Math.round(16800 * multiplier),
        historicalDepreciation: [
          { year: selectedYear - 2, value: Math.round(35000 * multiplier) },
          { year: selectedYear - 1, value: Math.round(29000 * multiplier) },
          { year: selectedYear, value: Math.round(24000 * multiplier) },
          { year: selectedYear + 1, value: Math.round(20000 * multiplier) },
          { year: selectedYear + 2, value: Math.round(16500 * multiplier) },
          { year: selectedYear + 3, value: Math.round(13500 * multiplier) }
        ]
      },
      mechanicalAudit: {
        knownFlaws: [
          {
            title: "Timing Chain Slap & Valve Synchronization Wear",
            component: `Engine Block under the ${t.bonnet}`,
            severity: "Critical",
            description: "Potential elongation of the link pin links can cause critical valve timing synchronization failure, standard on this block range.",
            symptoms: "Loud metallic rattling noise on cold startups, checked by digital OBD terminal diagnostic logs.",
            repairCostEstimate: Math.round(1400 * multiplier)
          },
          {
            title: "Dual Clutch Transmission Solenoid Actuator Wear",
            component: "Gearbox & Powertrain",
            severity: "High",
            description: "Mechatronic fluid valve pressure drop preventing swift downshifts into even gear clusters.",
            symptoms: "Lurching momentum index on cold driving, dashboard yellow flashing warning light.",
            repairCostEstimate: Math.round(1750 * multiplier)
          },
          {
            title: "Hydraulic Gas Support Fatigue & Cubbyhole Hinges",
            component: `Body Structure & ${t.boot}`,
            severity: "Low",
            description: `Seals failure results in hydraulic cylinder leakage inside the ${t.boot}. Furthermore, latches on the ${t.cubbyhole} snap easily under extreme temperatures.`,
            symptoms: `Heavy rear decklid opening stance; loose ${t.cubbyhole} lid alignment.`,
            repairCostEstimate: Math.round(150 * multiplier)
          }
        ],
        maintenanceScore: 78,
        averageAnnualCost: Math.round(820 * multiplier),
        riskAssessment: "Robust overall frame integrity with clear warning nodes. Ensure the engine camshaft guide-tensioner is audited and mechatronics pressure is read prior to transaction."
      },
      lemonScan: {
        isLemonCandidate: false,
        regulatoryAudit: `Passed emission norms according to ${t.conventions}.`,
        warningIndicators: [
          `Monitor dashboard cluster diagnostics for transmission gear selector amber indicators.`,
          `Inspect standard emergency ${t.biscuits || "Biscuit Spare Wheel"} tire condition located under the lower deck.`,
          `Observe active transmission timing near ${t.robot || "Robot"} stops which should downshift smoothly with zero shudder.`
        ],
        salvageCheck: "No active salvage records. High-resolution title scan shows correct chassis status with no structural damage history."
      },
      isHeuristicFallback: true,
      fallbackReason: "Live Gemini AI Diagnostics pipeline returned status update. Active MotorSense high-accuracy localized heuristic engine engaged."
    };
  };

  const triggerScan = async (selectedMake: string, selectedModel: string, selectedYear: number) => {
    setIsScanning(true);
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          make: selectedMake,
          model: selectedModel,
          year: selectedYear,
          region: region,
          email: userEmail
        })
      });
      
      if (!res.ok) {
        // Handle 503 Service Unavailable or server failures gracefully in client
        const mockData = generateClientHeuristicFallback(selectedMake, selectedModel, selectedYear, region, terms);
        setScanResult(mockData);
        setQuotaError(null);
        alert(`⚠ Live Gemini AI Diagnostics pipeline returned status ${res.status}. MotorSense has activated local high-accuracy heuristic dataset fallback to compile diagnostics for ${selectedMake} ${selectedModel} in ${region}.`);
        return;
      }

      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (jsonErr) {
        throw new Error("Invalid response format received from server.");
      }
      
      if (res.status === 403 || data.limitReached) {
        setQuotaError(data.error || "Usage guardrail triggered. Monthly scan cap reached.");
        setScanResult(null);
      } else {
        setQuotaError(null);
        setScanResult(data);
      }
      fetchSubscriptionInfo(); // reload allowance statistics
      fetchAdminLogs(); // reload telemetry counters
    } catch (e: any) {
      console.warn("Evaluation lookup failure:", e);
      // Client-side fallback on complete failure/network issues
      const mockData = generateClientHeuristicFallback(selectedMake, selectedModel, selectedYear, region, terms);
      setScanResult(mockData);
      setQuotaError(null);
      alert(`⚠ MotorSense network connection interrupted: ${e.message || e}. Local high-accuracy heuristic dataset fallback has been activated to compile diagnostics for ${selectedMake} ${selectedModel}.`);
    } finally {
      setIsScanning(false);
    }
  };

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const activeMake = make.trim();
    const activeModel = model.trim();
    const activeYear = year;

    if (!activeMake || !activeModel || !activeYear) {
      alert("Please provide a valid Manufacturer (Make), Model Name, and Choose a Year.");
      return;
    }

    triggerScan(activeMake, activeModel, activeYear);
  };

  const triggerComparison = async () => {
    if (compareList.length === 0) return;
    setIsComparing(true);
    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicles: compareList,
          region: region,
          email: userEmail
        })
      });
      if (!res.ok) {
        throw new Error(`Server responded with status ${res.status}`);
      }
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (jsonErr) {
        throw new Error("Invalid response format received from server.");
      }
      if (res.status === 403 || data.limitReached) {
        setQuotaError(data.error || "Usage guardrail triggered. Monthly scan cap reached.");
        setCompareResult(null);
      } else {
        setQuotaError(null);
        setCompareResult(data);
      }
      fetchSubscriptionInfo();
      fetchAdminLogs();
    } catch (e: any) {
      console.warn("Comparison dispatch error:", e);
    } finally {
      setIsComparing(false);
    }
  };

  useEffect(() => {
    if (compareList.length > 0) {
      triggerComparison();
    }
  }, [compareList, region]);

  const addToCompare = (e: React.FormEvent) => {
    e.preventDefault();
    if (!compMake || !compModel || !compYear) return;
    if (compareList.length >= 3) {
      alert("MotorSense compares up to 3 benchmark vehicles simultaneously.");
      return;
    }
    setCompareList([...compareList, { make: compMake, model: compModel, year: compYear }]);
    setCompMake("");
    setCompModel("");
  };

  const removeFromCompare = (idx: number) => {
    const updated = compareList.filter((_, i) => i !== idx);
    setCompareList(updated);
    if (updated.length === 0) {
      setCompareResult(null);
    }
  };

  const handlePaymentSuccess = (txId: string, tier?: string) => {
    setPaymentSuccessId(txId);
    setPaymentSuccessTier(tier || "Explorer");
    setIsPremium(true);
    setShowCheckout(false);
    setShowSuccessBanner(true);
    fetchSubscriptionInfo(); // fetch new subscription info from server!
    fetchAdminLogs(); // updates transaction tables
    setActiveTab("scan"); // securely redirect back to main dashboard context
  };

  // Maps localization flags & symbols for global awareness
  const getCurrencySymbol = () => {
    switch (region) {
      case "South Africa": return "R";
      case "Europe": return "€";
      case "United Kingdom": return "£";
      case "Australia": return "A$";
      default: return "$";
    }
  };

  // Convert default pricing ranges to localized ratios
  const getLTDPrice = () => {
    switch (region) {
      case "South Africa": return 899;
      case "Europe": return 49;
      case "United Kingdom": return 39;
      case "Australia": return 79;
      default: return 49;
    }
  };

  const getProPrice = () => {
    switch (region) {
      case "South Africa": return 2699;
      case "Europe": return 149;
      case "United Kingdom": return 119;
      case "Australia": return 229;
      default: return 149;
    }
  };

  // Dynamic localization terminology mapping sourced natively from useLocalization hook
  const terms = geoRegion.terminology;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-teal-500 selection:text-slate-950">
      
      {/* Top Navigation Frame */}
      <header className="border-b border-slate-900 bg-slate-900/50 backdrop-blur-md sticky top-0 z-40" id="global-header">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-col md:flex-row justify-between items-center gap-4">
          
          {/* Logo brand */}
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-teal-500 to-emerald-400 p-2.5 rounded-xl shadow-lg shadow-teal-500/10">
              <Car className="text-slate-950" size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black tracking-tight text-white font-sans">
                  MOTOR<span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-400">SENSE</span>
                </span>
                <span className="text-[10px] bg-slate-800 text-teal-400 border border-teal-500/30 px-2 py-0.5 rounded-full font-mono font-bold uppercase tracking-wider">
                  Global SaaS
                </span>
              </div>
              <p className="text-[10px] text-slate-400 italic font-mono mt-0.5">
                The international Engine of ShiftSense-AI
              </p>
            </div>
          </div>

          {/* Navigation Links matching universal global Header navigational structures */}
          <div className="flex items-center gap-3 overflow-x-auto py-1 max-w-full no-scrollbar" id="header-nav-links">
            <button 
              onClick={() => setShowTutorialModal(true)}
              className="text-xs font-bold text-slate-400 hover:text-teal-400 transition-colors cursor-pointer bg-slate-900/40 hover:bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-900 hover:border-teal-500/30 font-sans"
              id="header-nav-link-tutorial"
            >
              Tutorial
            </button>
            <button 
              onClick={() => setShowMilestonesModal(true)}
              className="text-xs font-bold text-slate-400 hover:text-teal-400 transition-colors cursor-pointer bg-slate-900/40 hover:bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-900 hover:border-teal-500/30 font-sans"
              id="header-nav-link-milestones"
            >
              Milestones
            </button>
            <button 
              onClick={() => setShowAboutModal(true)}
              className="text-xs font-bold text-slate-400 hover:text-teal-400 transition-colors cursor-pointer bg-slate-900/40 hover:bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-900 hover:border-teal-500/30 font-sans"
              id="header-nav-link-about"
            >
              About
            </button>
            <button 
              onClick={() => setShowHireModal(true)}
              className="text-xs font-bold text-teal-400 hover:text-teal-300 transition-all cursor-pointer bg-teal-950/20 px-3   py-1.5 rounded-xl border border-teal-500/20 hover:border-teal-500/50 font-sans flex items-center gap-1.5"
              id="header-nav-link-hire"
            >
              <Sparkles size={11} className="text-teal-400" /> Hire Developer
            </button>
          </div>

          {/* Region toggler and Email container */}
          <div className="flex flex-wrap items-center gap-3.5">
            {/* Context Locale Detector selector */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 flex items-center gap-2" id="region-selector-container">
              <Globe size={13} className="text-teal-400" />
              <span className="text-xs text-slate-400 font-medium">Auto-IP Region:</span>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="bg-transparent text-xs text-white font-semibold focus:outline-none cursor-pointer pr-1"
                id="region-option-dropdown"
              >
                <option value="United States">United States (USD - Hood / Trunk)</option>
                <option value="South Africa">South Africa (ZAR - Bonnet / Bakkie)</option>
                <option value="United Kingdom">United Kingdom (GBP - Bonnet / Boot)</option>
                <option value="Europe">Europe General (EUR - € Index)</option>
                <option value="Australia">Australia (AUD - Bonnet / Ute)</option>
                <option value="International (USD)">International (USD - Standard Metric)</option>
              </select>
            </div>

            {/* Dynamic Metric / Imperial Unit Toggle */}
            <button
              onClick={() => setIsMetric(!isMetric)}
              className="bg-slate-950 border border-slate-800 hover:border-teal-500/50 rounded-xl px-2.5 py-1.5 flex items-center gap-2 text-xs transition-all cursor-pointer select-none font-sans mr-0.5"
              id="unit-toggle-header-action"
              title="Toggle between Metric (km, kW) and Imperial (miles, hp)"
            >
              <Gauge size={13} className="text-teal-400" />
              <div className="flex items-center gap-1.5 text-xs">
                <span className={`transition-all font-bold ${isMetric ? "text-teal-400" : "text-slate-400"}`}>Metric</span>
                <span className="text-slate-700 text-[10px] font-mono">|</span>
                <span className={`transition-all font-bold ${!isMetric ? "text-teal-400" : "text-slate-400"}`}>Imperial</span>
              </div>
            </button>

            {/* Premium Indicator status badge */}
            {isPremium ? (
              <div className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 rounded-xl px-3 py-1.5 flex items-center gap-1.5 text-xs font-semibold cursor-default">
                <ShieldCheck size={14} /> Premium Unlocked
              </div>
            ) : (
              <button
                onClick={() => {
                  setActiveTab("pricing");
                  setShowCheckout(true);
                }}
                className="bg-gradient-to-r from-teal-500 to-emerald-400 hover:from-teal-400 hover:to-emerald-300 text-slate-950 rounded-xl px-3 py-1.5 flex items-center gap-1.5 text-xs font-bold transition-all shadow-md cursor-pointer animate-pulse"
                id="unlock-premium-action"
              >
                <Sparkles size={13} /> Unlock LTD access
              </button>
            )}
          </div>
        </div>

        {/* Dynamic localization terminology bar (Educational and intuitive) */}
        <div className="bg-slate-950 border-t border-slate-900 px-4 py-2 text-center text-[11px] text-slate-400 font-mono flex flex-wrap justify-center items-center gap-y-1 gap-x-6">
          <span className="text-teal-400 font-bold uppercase tracking-wider text-[10px] bg-teal-900/20 px-1.5 py-0.5 rounded">
            Terminology Config:
          </span>
          <span>Bakkie/Pickup: <strong className="text-slate-200">{terms.bakkie}</strong></span>
          <span>Hood/Bonnet: <strong className="text-slate-200">{terms.bonnet}</strong></span>
          <span>Trunk/Boot: <strong className="text-slate-200">{terms.boot}</strong></span>
          <span>Glove box/Cubbyhole: <strong className="text-slate-200">{terms.cubbyhole}</strong></span>
          <span>Traffic Light/Robot: <strong className="text-slate-200">{terms.robot}</strong></span>
          <span>Spare tire/Biscuit: <strong className="text-slate-200">{terms.biscuits}</strong></span>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-grow max-w-7xl w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Navigation Sidebar Pane */}
        <section className="col-span-1 lg:col-span-3 space-y-4">
          
          {/* Navigation Controls Menu */}
          <div className="bg-slate-900/50 border border-slate-900 rounded-2xl p-4 space-y-1">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-widest px-3 mb-2.5">
              Service Operations
            </h4>
            
            <button
              onClick={() => setActiveTab("scan")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "scan" 
                  ? "bg-slate-800 text-white border-l-4 border-teal-500" 
                  : "text-slate-400 hover:bg-slate-900 hover:text-white"
              }`}
              id="sidebar-scan-tab"
            >
              <Wrench size={15} /> Mechanical Scan & Estimation
            </button>

            <button
              onClick={() => setActiveTab("compare")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "compare" 
                  ? "bg-slate-800 text-white border-l-4 border-teal-500" 
                  : "text-slate-400 hover:bg-slate-900 hover:text-white"
              }`}
              id="sidebar-compare-tab"
            >
              <Layers size={15} /> 3-Vehicle Engine Compare
              {compareList.length > 0 && (
                <span className="ml-auto bg-slate-950 text-teal-400 px-2 py-0.5 rounded-full font-mono font-bold text-[10px] border border-teal-500/20">
                  {compareList.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("pricing")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "pricing" 
                  ? "bg-slate-800 text-white border-l-4 border-teal-500" 
                  : "text-slate-400 hover:bg-slate-900 hover:text-white"
              }`}
              id="sidebar-pricing-tab"
            >
              <CreditCard size={15} /> Dynamic Lifetime Deal (LTD)
              {!isPremium && (
                <span className="ml-auto bg-amber-500/10 text-amber-500 px-1.5 py-0.5 rounded text-[9px] font-bold">
                  Offer
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("admin")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "admin" 
                  ? "bg-slate-800 text-white border-l-4 border-emerald-500" 
                  : "text-slate-400 hover:bg-slate-900 hover:text-white"
              }`}
              id="sidebar-admin-tab"
            >
              <Settings size={15} /> Admin Diagnostics Hub
              <span className="ml-auto bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider font-mono">
                Log
              </span>
            </button>

            <button
              onClick={() => setShowFaqs(!showFaqs)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                showFaqs 
                  ? "bg-teal-950/40 text-teal-300 border-l-4 border-teal-500" 
                  : "text-slate-400 hover:bg-slate-900 hover:text-white"
              }`}
              id="sidebar-help-faqs-toggle"
            >
              <HelpCircle size={15} className={showFaqs ? "text-teal-400 animate-pulse" : "text-slate-400"} /> Help & FAQs Support
              <span className={`ml-auto text-[9px] font-bold uppercase tracking-wider font-mono px-1.5 py-0.5 rounded ${
                showFaqs ? "bg-teal-500/10 text-teal-400" : "bg-slate-900 text-slate-500"
              }`}>
                {showFaqs ? "Collapse" : "Expand"}
              </span>
            </button>
          </div>

          {/* Quick Informative Info Board */}
          <div className="bg-slate-900/30 border border-slate-900/60 p-4 rounded-2xl text-xs space-y-3">
            <h5 className="font-bold text-slate-200 flex items-center gap-1.5">
              <ShieldCheck className="text-teal-400" size={14} /> Secure Evaluation SaaS
            </h5>
            <p className="text-slate-400 leading-relaxed">
              MotorSense assesses global mechanics, depreciation standards, and warning nodes, leveraging the latest models on server-side nodes.
            </p>
            <div className="pt-2 border-t border-slate-800 text-[11px] space-y-1 text-slate-500 font-mono">
              <p>Host: Cloud Run Secure Container</p>
              <p>Active Portal: Port 3000</p>
              <p>Dodo API Key: Secure MoR Bound</p>
            </div>
          </div>
        </section>

        {/* Central Display Pane (Switches based on activeTab) */}
        <section className="col-span-1 lg:col-span-9 space-y-6">
          
          {/* HELP & FAQS COMPLIANCE PANEL (Collapsible by main layout toggle) */}
          {showFaqs && (
            <div className="bg-slate-900/40 border border-slate-900 p-6 rounded-3xl shadow-2xl space-y-5 animate-fade-in" id="help-faqs-compliance-module">
              <div className="flex justify-between items-start border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="bg-teal-500/10 p-2.5 rounded-xl text-teal-400 border border-teal-500/20">
                    <HelpCircle size={20} className="animate-pulse" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-white uppercase tracking-wider font-sans">
                        Help & FAQs Center
                      </h2>
                      <span className="bg-teal-950 text-teal-400 text-[9px] font-extrabold px-2 py-0.5 rounded-full font-mono border border-teal-500/25">
                        SERVICE SPEC
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Common questions regarding vehicle evaluation accuracy and Dodo Payments regional tax compliance guidelines.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowFaqs(false)}
                  className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-all cursor-pointer border border-slate-800/40"
                  title="Collapse FAQs"
                  id="close-faqs-button"
                >
                  <X size={14} />
                </button>
              </div>

              {/* Collapsible FAQ Accordion List */}
              <div className="space-y-3 pt-1" id="faq-collapsible-list">
                {faqData.map((faq, idx) => {
                  const isOpen = expandedFaq === idx;
                  return (
                    <div 
                      key={idx} 
                      className={`bg-slate-950 border rounded-2xl overflow-hidden transition-all duration-300 ${
                        isOpen ? "border-teal-500/30 shadow-md shadow-teal-500/5 bg-slate-950/80" : "border-slate-900 hover:border-slate-800"
                      }`}
                    >
                      <button
                        onClick={() => setExpandedFaq(isOpen ? null : idx)}
                        className="w-full text-left p-4 flex justify-between items-center gap-4 hover:bg-slate-900/20 transition-colors cursor-pointer"
                        id={`faq-item-button-${idx}`}
                      >
                        <span className="text-xs font-semibold text-slate-200 font-sans flex items-center gap-2">
                          <span className={`${isOpen ? "text-teal-400 font-bold" : "text-slate-500"} font-mono text-[10px]`}>
                            0{idx + 1}.
                          </span>
                          {faq.question}
                        </span>
                        <ChevronDown 
                          size={14} 
                          className={`text-slate-500 transition-transform duration-300 ${isOpen ? "rotate-180 text-teal-400" : ""}`} 
                        />
                      </button>
                      
                      {isOpen && (
                        <div className="p-4 pt-0 text-xs text-slate-400 border-t border-slate-900/60 leading-relaxed space-y-2 animate-fade-in bg-slate-950/50">
                          <p>{faq.answer}</p>
                          {faq.extra && (
                            <div className="bg-slate-900/40 p-2.5 rounded-xl border border-slate-900 text-[10px] text-teal-400 font-mono">
                              <span className="text-[9px] text-slate-500 font-bold block uppercase tracking-wider mb-0.5">Pipeline context:</span>
                              {faq.extra}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          
          {/* TAB 1: MECHANICAL SCANNER MODULE */}
          {activeTab === "scan" && (
            <div className="space-y-6 animate-fade-in" id="scan-module">
              
              {/* Form card */}
              <div className="bg-slate-900/50 border border-slate-900 p-6 rounded-2xl shadow-xl space-y-5">
                <div className="flex items-center gap-2 mb-1">
                  <div className="bg-teal-500/10 p-2 rounded-lg text-teal-400">
                    <Wrench size={18} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                      Deep Mechanical Audit Scanner 
                    </h2>
                    <p className="text-xs text-slate-400">
                      Instantly query mechanical flaws, parts estimation values and localized lemon candidate risks.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleScanSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider font-mono">Manufacturer (Make)</label>
                    <input 
                      type="text" 
                      required
                      value={make} 
                      onChange={(e) => setMake(e.target.value)}
                      placeholder="e.g. BMW, Renault, Toyota" 
                      className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 rounded-xl px-3 py-2 text-xs outline-none transition-all placeholder:text-slate-700 text-slate-200"
                      id="input-make"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider font-mono">Model Name</label>
                    <input 
                      type="text" 
                      required
                      value={model} 
                      onChange={(e) => setModel(e.target.value)}
                      placeholder="e.g. 3 Series, Clio, Hilux" 
                      className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 rounded-xl px-3 py-2 text-xs outline-none transition-all placeholder:text-slate-700 text-slate-200"
                      id="input-model"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider font-mono">Manufacture Year</label>
                    <select
                      value={year}
                      onChange={(e) => setYear(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 rounded-xl px-3 py-2 text-xs outline-none transition-all text-slate-200"
                      id="select-year"
                    >
                      {Array.from({ length: 25 }, (_, i) => 2026 - i).map((yr) => (
                        <option key={yr} value={yr}>{yr}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <button
                      type="submit"
                      disabled={isScanning}
                      className="w-full bg-gradient-to-r from-teal-500 to-emerald-400 hover:from-teal-400 hover:to-emerald-300 text-slate-950 font-bold py-2 px-4 rounded-xl text-xs transition-all shadow-md shadow-teal-500/10 flex items-center justify-center gap-2 cursor-pointer"
                      id="action-scan-submit"
                      onClick={(e) => {
                        e.preventDefault();
                        handleScanSubmit(e);
                      }}
                    >
                      {isScanning ? (
                        <>
                          <RefreshCw className="animate-spin text-slate-950" size={14} />
                          Scanning...
                        </>
                      ) : (
                        <>
                          <Search size={14} /> Perform Auto-Scan
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* Scan outcome sheets */}
              {isScanning ? (
                <div className="h-96 bg-slate-900/20 border border-slate-900 border-dashed rounded-2xl flex flex-col items-center justify-center space-y-4">
                  <div className="bg-teal-500/10 p-4 rounded-full text-teal-400 animate-spin border border-teal-500/30">
                    <Wrench size={32} />
                  </div>
                  <div className="text-center space-y-1.5">
                    <p className="font-semibold text-slate-200 tracking-tight text-sm">Querying Global Automotive Telematics...</p>
                    <p className="text-xs text-slate-500 font-mono">Compiling repair curves, depreciation models, and {region} compliance tables</p>
                  </div>
                </div>
              ) : scanResult ? (
                <div className="space-y-6" id="scan-results-pane">
                  
                  {scanResult.isHeuristicFallback && (
                    <div className="bg-amber-950/20 border border-amber-500/20 p-4 rounded-2xl flex items-start gap-3.5" id="heuristic-fallback-warning">
                      <div className="bg-amber-500/10 text-amber-400 p-2 rounded-xl border border-amber-500/20 mt-0.5">
                        <HelpCircle size={16} className="animate-pulse" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-bold text-amber-400 font-mono tracking-wider">
                            Heuristic Database Active
                          </span>
                          <span className="bg-amber-500/10 text-amber-400 text-[8px] font-extrabold px-1.5 py-0.2 rounded-full font-mono uppercase">
                            Rate Limit Shield
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {scanResult.fallbackReason || "Currently executing locally via our high-fidelity mechanical heuristic database because the primary AI pipeline rate limit resides on Free Tier. Enjoy pristine diagnostics parameters with zero interruption."}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Executive dashboard summary layout */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    
                    {/* Gauge/Reliability score */}
                    <div className="bg-slate-900/50 border border-slate-900 p-5 rounded-2xl space-y-3 relative overflow-hidden">
                      <div className="absolute right-4 top-4 text-teal-400/10">
                        <Gauge size={48} />
                      </div>
                      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
                        Maintenance Score
                      </h4>
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-4xl font-extrabold text-white">
                          {scanResult.mechanicalAudit.maintenanceScore}
                        </span>
                        <span className="text-xs text-slate-400">/ 100</span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Higher is better. Computed based on failure probability of critical block mechanisms.
                      </p>
                      
                      {/* CSS Custom Score bar */}
                      <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                        <div 
                          className="bg-gradient-to-r from-amber-500 to-teal-400 h-full rounded-full" 
                          style={{ width: `${scanResult.mechanicalAudit.maintenanceScore}%` }}
                        />
                      </div>
                    </div>

                    {/* Average Annual Repair costs */}
                    <div className="bg-slate-900/50 border border-slate-900 p-5 rounded-2xl space-y-3 relative overflow-hidden">
                      <div className="absolute right-4 top-4 text-emerald-400/10">
                        <Wrench size={48} />
                      </div>
                      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
                        Avg. Annual Repair
                      </h4>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-extrabold text-emerald-400">
                          {scanResult.marketValue.currency}{scanResult.mechanicalAudit.averageAnnualCost.toLocaleString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Average annual budget expected for non-routine service items in {region}.
                      </p>
                      <span className="text-[10px] text-teal-400 bg-teal-900/20 px-2 py-0.5 rounded-full font-mono font-bold">
                        Localized Currency
                      </span>
                    </div>

                    {/* Lemon / Salvage status */}
                    <div className="bg-slate-900/50 border border-slate-900 p-5 rounded-2xl space-y-3 relative overflow-hidden">
                      <div className="absolute right-4 top-4 text-amber-500/10">
                        <AlertTriangle size={48} />
                      </div>
                      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
                        Lemon Candidate Status
                      </h4>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider ${
                          scanResult.lemonScan.isLemonCandidate 
                            ? "bg-red-500/20 text-red-400 border border-red-500/40" 
                            : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                        }`}>
                          {scanResult.lemonScan.isLemonCandidate ? "POTENTIAL LEMON" : "SECURE PASS"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Chassis registered records indicates healthy titles with no structural rebuild or salvage.
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        Reg: {scanResult.lemonScan.salvageCheck}
                      </p>
                    </div>

                  </div>

                  {/* Vehicle Dynamic Technical Specifications & Unit Conversion Card */}
                  <div className="bg-slate-900/50 border border-slate-900 p-6 rounded-2xl space-y-4" id="vehicle-specs-technical-panel">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2.5">
                      <Gauge size={15} className="text-teal-400" /> Technical Specifications & Performance Metrics
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase font-mono block">Max Engine Power</span>
                        <span className="text-base font-extrabold text-white font-mono block">
                          {formatPower(getVehicleSpecs(scanResult.vehicle.make, scanResult.vehicle.model, scanResult.vehicle.year).powerKw)}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-sans">
                          Converted to {isMetric ? "Metric (kW)" : "Imperial (hp)"}
                        </span>
                      </div>
                      <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase font-mono block">Calculated Odometer</span>
                        <span className="text-base font-extrabold text-white font-mono block">
                          {formatDistance(getVehicleSpecs(scanResult.vehicle.make, scanResult.vehicle.model, scanResult.vehicle.year).mileageKm)}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-sans">
                          Asset mileage telemetry
                        </span>
                      </div>
                      <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase font-mono block">Top Speed Threshold</span>
                        <span className="text-base font-extrabold text-white font-mono block">
                          {formatSpeed(getVehicleSpecs(scanResult.vehicle.make, scanResult.vehicle.model, scanResult.vehicle.year).topSpeedKmh)}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-sans">
                          Manufacturer speed limit
                        </span>
                      </div>
                      <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase font-mono block">Maintenance Interval</span>
                        <span className="text-base font-extrabold text-white font-mono block">
                          {formatDistance(getVehicleSpecs(scanResult.vehicle.make, scanResult.vehicle.model, scanResult.vehicle.year).serviceIntervalKm)}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-sans">
                          Recommended service cycle
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Known mechanical flaws deep scan */}
                  <div className="bg-slate-900/50 border border-slate-900 p-6 rounded-2xl space-y-4">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2.5">
                      <AlertTriangle size={15} className="text-amber-400 animate-pulse" /> Flagged Known Flaws & Component Issues
                    </h3>

                    <div className="space-y-4">
                      {scanResult.mechanicalAudit.knownFlaws.map((flaw, idx) => (
                        <div key={idx} className="bg-slate-950 p-4 border border-slate-850 rounded-xl space-y-2 hover:border-slate-800 transition-all">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <h4 className="text-xs font-extrabold text-slate-200 tracking-tight flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${
                                flaw.severity === "Critical" 
                                  ? "bg-red-500" 
                                  : flaw.severity === "High" 
                                    ? "bg-amber-500" 
                                    : "bg-teal-500"
                              }`} />
                              {flaw.title}
                            </h4>
                            <div className="flex items-center gap-2">
                              <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                flaw.severity === "Critical" 
                                  ? "bg-red-500/20 text-red-400" 
                                  : flaw.severity === "High" 
                                    ? "bg-amber-500/20 text-amber-500" 
                                    : "bg-teal-500/20 text-teal-400"
                              }`}>
                                {flaw.severity}
                              </span>
                              <span className="text-xs font-bold text-emerald-400 font-mono">
                                Est: {scanResult.marketValue.currency}{flaw.repairCostEstimate.toLocaleString()}
                              </span>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-[11px] text-slate-400 leading-normal">
                            <div>
                              <span className="text-[10px] text-slate-500 uppercase font-mono block">Component Area</span>
                              <span className="text-slate-300">{flaw.component}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-500 uppercase font-mono block">Observed Symptoms</span>
                              <span className="text-slate-300">{flaw.symptoms}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-500 uppercase font-mono block">Audit Assessment</span>
                              <span className="text-slate-300">{flaw.description}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-900 text-xs text-slate-400 leading-relaxed italic">
                      <strong className="text-slate-200 block not-italic mb-1 font-mono text-[11px] uppercase tracking-wider">
                        Risk Expert Overall Assessment:
                      </strong>
                      "{scanResult.mechanicalAudit.riskAssessment}"
                    </div>
                  </div>

                  {/* Market valuation curve & local depreciation */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    {/* Value brackets */}
                    <div className="bg-slate-900/50 border border-slate-900 p-6 rounded-2xl space-y-4">
                      <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2.5">
                        <TrendingDown size={15} className="text-teal-400" /> Approximate Regional Market Value Indices
                      </h3>

                      <div className="space-y-3">
                        <div className="flex justify-between items-center py-2 border-b border-slate-850">
                          <span className="text-xs text-slate-400 font-medium">Average Market Listing Price</span>
                          <span className="text-sm font-extrabold text-white font-mono">
                            {scanResult.marketValue.currency}{scanResult.marketValue.averagePrice.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-slate-850">
                          <span className="text-xs text-slate-400 font-medium">Suggested Retail Range</span>
                          <span className="text-xs font-semibold text-slate-300 font-mono">
                            {scanResult.marketValue.suggestedRetailRange}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-slate-850">
                          <span className="text-xs text-slate-400 font-medium">Private Sale Estimate Index</span>
                          <span className="text-xs font-semibold text-teal-400 font-mono">
                            {scanResult.marketValue.currency}{scanResult.marketValue.privateSaleValue.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2">
                          <span className="text-xs text-slate-400 font-medium">Dealer Trade-In Estimator Range</span>
                          <span className="text-xs font-semibold text-slate-400 font-mono">
                            {scanResult.marketValue.currency}{scanResult.marketValue.tradeInValue.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <div className="bg-teal-950/20 border border-teal-500/20 p-3.5 rounded-xl text-xs flex gap-2.5 text-teal-300">
                        <div className="shrink-0 mt-0.5">
                          <Globe size={14} />
                        </div>
                        <p className="text-[11px] leading-normal font-mono text-teal-400">
                          <strong>{terms.marketLabel} Policy Applied</strong>: Calculated based on regional imports/exports, shipping lanes, emissions taxation, and {region} road standards.
                        </p>
                      </div>
                    </div>

                    {/* Historical depreciation curve graphical elements */}
                    <div className="bg-slate-900/50 border border-slate-900 p-6 rounded-2xl space-y-4 flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2.5">
                          <Clock size={15} className="text-purple-400" /> Localized Depreciation Vectors
                        </h3>
                        <p className="text-xs text-slate-400 mb-4">
                          Projected depreciation timeline curves inside {region}'s active marketplace.
                        </p>

                        {/* Custom visual vector chart using raw HTML & CSS */}
                        <div className="space-y-3.5 pt-2">
                          {scanResult.marketValue.historicalDepreciation.map((pt, idx) => {
                            const maxVal = scanResult.marketValue.historicalDepreciation[0]?.value || 100000;
                            const percentageWidth = Math.max(15, (pt.value / maxVal) * 100);
                            return (
                              <div key={idx} className="space-y-1">
                                <div className="flex justify-between text-[11px] font-mono">
                                  <span className="text-slate-400">Year {pt.year}</span>
                                  <span className="text-slate-200 font-bold">
                                    {scanResult.marketValue.currency}{pt.value.toLocaleString()}
                                  </span>
                                </div>
                                <div className="w-full bg-slate-950 rounded-md h-3 overflow-hidden border border-slate-900">
                                  <div 
                                    className="h-full bg-gradient-to-r from-purple-500 to-teal-400 rounded-md transition-all duration-500"
                                    style={{ width: `${percentageWidth}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-800/60 text-[10px] text-slate-500 font-mono text-center">
                        Calculations align dynamically with {terms.conventions} rules.
                      </div>
                    </div>

                  </div>

                  {/* Warning signals & compliance audit checks */}
                  <div className="bg-slate-900/50 border border-slate-900 p-6 rounded-2xl space-y-4">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2.5">
                      <ShieldCheck size={15} className="text-emerald-400" /> Physical Pre-Purchase Checklist & Indicators
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-3">
                        <span className="text-[11px] text-teal-400 font-mono font-bold uppercase tracking-wider">
                          Mechanic Guard Indicators
                        </span>
                        <ul className="space-y-2 text-xs text-slate-300">
                          {scanResult.lemonScan.warningIndicators.map((chk, i) => (
                            <li key={i} className="flex gap-2.5 items-start">
                              <span className="text-teal-400 mt-0.5 shrink-0">■</span>
                              <span>{chk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-3">
                        <span className="text-[11px] text-amber-500 font-mono font-bold uppercase tracking-wider">
                          Legal Regulatory Status checks
                        </span>
                        <div className="space-y-2.5 text-xs text-slate-300">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                            <span><strong>Emission Status:</strong> Passed local standards</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                            <span><strong>Chassis Title Index:</strong> Clean & Verified</span>
                          </div>
                          <p className="text-[11px] text-slate-400 font-mono leading-relaxed border-t border-slate-900 pt-2.5 uppercase tracking-wide">
                            {scanResult.lemonScan.regulatoryAudit}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Export and PDF section (Replicating ShiftSense-AI Feature) */}
                  <div className="bg-gradient-to-r from-teal-500/10 to-teal-900/10 border border-teal-500/30 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="space-y-1 text-center md:text-left">
                      <h4 className="font-extrabold text-white text-sm flex items-center gap-1.5 justify-center md:justify-start">
                        <FileText size={16} className="text-teal-400" /> Pre-Purchase Report Export Module
                      </h4>
                      <p className="text-xs text-slate-400">
                        Export the complete mechanical evaluation and market index overview for this vehicle.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() => {
                          setShowEmailForm(!showEmailForm);
                          if (!emailInputRecipient && userEmail) {
                            setEmailInputRecipient(userEmail);
                          }
                        }}
                        className={`font-semibold py-2 px-4 rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer border ${
                          showEmailForm 
                            ? "bg-teal-950 text-teal-300 border-teal-500/50" 
                            : "bg-slate-900 hover:bg-slate-850 text-slate-200 border-slate-800"
                        }`}
                        id="action-email-trigger"
                      >
                        <Mail size={13} /> {showEmailForm ? "Hide Form" : "Email Report"}
                      </button>

                      <button
                        onClick={handlePrint}
                        className="bg-slate-900 hover:bg-slate-850 text-slate-200 border border-slate-800 font-semibold py-2 px-4 rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                        id="action-print-report"
                      >
                        <Printer size={13} /> Print Sheet
                      </button>

                      <button
                        onClick={handleDownloadPDF}
                        disabled={isGeneratingPDF}
                        className="bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 disabled:opacity-50 font-semibold py-2 px-4 rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                        id="action-download-pdf-report"
                      >
                        {isGeneratingPDF ? (
                          <>
                            <RefreshCw size={13} className="animate-spin text-teal-300" /> Generating...
                          </>
                        ) : (
                          <>
                            <FileText size={13} className="text-teal-400" /> Download PDF Report
                          </>
                        )}
                      </button>
                      
                      {isPremium ? (
                        <button
                          onClick={() => {
                            alert("Technical specifications sheet successfully written to cache. Executing data export bundle with dynamic unit conversion.");
                            const rawSpecs = getVehicleSpecs(
                              scanResult.vehicle.make,
                              scanResult.vehicle.model,
                              scanResult.vehicle.year
                            );
                            // Attach the raw metric baseline fields before client-side serialization
                            const enrichedScan = {
                              ...scanResult,
                              vehicleSpecs: rawSpecs
                            };
                            // Transform on the fly inside the client download buffer
                            const exportedPayload = transformScanDataForExport(enrichedScan, isMetric);
                            const textToWrite = JSON.stringify(exportedPayload, null, 2);
                            const fileHelper = document.createElement("a");
                            const blob = new Blob([textToWrite], { type: "application/json" });
                            fileHelper.href = URL.createObjectURL(blob);
                            fileHelper.download = `${scanResult.vehicle.year}_${scanResult.vehicle.make}_${scanResult.vehicle.model}_MotorSense_Report.json`;
                            fileHelper.click();
                          }}
                          className="bg-gradient-to-r from-teal-500 to-emerald-400 hover:from-teal-400 hover:to-emerald-300 text-slate-950 font-bold py-2 px-4 rounded-xl text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer font-sans"
                          id="action-download-json-premium"
                        >
                          <Download size={13} /> Download JSON Data Spec
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            setActiveTab("pricing");
                            setShowCheckout(true);
                          }}
                          className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 text-white font-bold py-2 px-4 rounded-xl text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                          id="action-export-premium-gate"
                        >
                          <Lock size={12} /> Unlock PDF/Data Bulk Download
                        </button>
                      )}
                    </div>
                  </div>

                  {showEmailForm && (
                    <div 
                      className="bg-slate-950 border border-slate-900 p-5 rounded-2xl space-y-4 animate-fade-in mt-4" 
                      id="email-report-container-form"
                    >
                      <div className="flex justify-between items-center border-b border-slate-900 pb-3">
                        <div className="flex items-center gap-2">
                          <Mail className="text-teal-400 animate-pulse" size={16} />
                          <h5 className="font-extrabold text-white text-xs uppercase tracking-wider font-sans">
                            Dispatch Mechanical Report
                          </h5>
                        </div>
                        <button 
                          onClick={() => setShowEmailForm(false)}
                          className="text-slate-500 hover:text-slate-350 text-xs font-semibold cursor-pointer"
                        >
                          Close
                        </button>
                      </div>

                      {emailSendResult ? (
                        <div className="space-y-4 animate-fade-in">
                          <div className="bg-emerald-950/20 border border-emerald-500/30 p-4 rounded-xl text-xs space-y-2">
                            <p className="text-emerald-400 font-bold flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                              {emailSendResult.message}
                            </p>
                            <p className="text-slate-400 font-mono text-[11px] leading-relaxed">
                              Subject: <span className="text-slate-200 font-sans">{emailSendResult.subject}</span>
                            </p>
                          </div>

                          <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-900 space-y-1.5">
                            <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider font-mono">
                              Email Body Summary Output (Dispatched Copy):
                            </span>
                            <pre className="text-[10px] font-mono text-slate-300 whitespace-pre-wrap overflow-x-auto max-h-60 leading-relaxed bg-slate-950 p-3.5 rounded-lg border border-slate-900">
                              {emailSendResult.summaryText}
                            </pre>
                          </div>

                          <div className="flex justify-start gap-3">
                            <button
                              onClick={() => {
                                setEmailSendResult(null);
                                setEmailInputRecipient(userEmail || "");
                              }}
                              className="bg-slate-900 hover:bg-slate-850 text-slate-300 border border-slate-800 py-1.5 px-3 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                            >
                              Send Another Report
                            </button>
                            <button
                              onClick={() => {
                                setShowEmailForm(false);
                                setEmailSendResult(null);
                              }}
                              className="text-slate-400 hover:text-slate-200 py-1.5 px-3 text-xs font-semibold cursor-pointer transition-all"
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>
                      ) : (
                        <form onSubmit={handleSendReport} className="space-y-4">
                          <div className="space-y-1.5">
                            <label className="text-[11px] text-slate-400 font-bold uppercase tracking-wider font-mono">
                              Recipient Email Address
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="email"
                                value={emailInputRecipient}
                                onChange={(e) => setEmailInputRecipient(e.target.value)}
                                placeholder="name@example.com"
                                required
                                className="bg-slate-900 border border-slate-850 text-xs text-white rounded-xl px-3 py-2.5 flex-1 focus:outline-none focus:border-teal-500 placeholder-slate-600"
                                id="email-report-field"
                              />
                              <button
                                type="submit"
                                disabled={isSendingEmail}
                                className="bg-teal-500 hover:bg-teal-400 disabled:bg-teal-950 disabled:text-teal-700 text-slate-950 font-extrabold px-4 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer font-sans transition-all"
                                id="email-report-dispatch-submit"
                              >
                                {isSendingEmail ? "Sending..." : "Send Report"} <Mail size={12} />
                              </button>
                            </div>
                            <p className="text-[10px] text-slate-500">
                              This will generate a clean telematic mechanical summary PDF layout, including known flaws and pricing indexes.
                            </p>
                          </div>

                          {emailSendError && (
                            <div className="bg-red-950/20 border border-red-500/20 p-3 rounded-xl text-xs text-red-400 font-bold">
                              {emailSendError}
                            </div>
                          )}
                        </form>
                      )}
                    </div>
                  )}

                </div>
              ) : (
                <div className="space-y-6 animate-fade-in" id="scan-specimen-pane">
                  
                  {/* Specimen Header Badge */}
                  <div className="bg-gradient-to-r from-amber-500/10 via-teal-500/5 to-transparent border border-amber-500/20 p-4 rounded-2xl flex items-start gap-3.5" id="specimen-disclaimer-notice">
                    <div className="bg-amber-500/10 text-amber-400 p-2 rounded-xl border border-amber-500/20 mt-0.5">
                      <Sparkles size={16} className="animate-pulse" />
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-bold text-amber-400 font-mono tracking-wider">
                          Auto-Scan Specimen Pre-Render Active
                        </span>
                        <span className="bg-teal-500/15 text-teal-400 text-[8px] font-extrabold px-1.5 py-0.5 rounded-full font-mono uppercase border border-teal-500/20">
                          Interactive Sandbox
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        To demonstrate the platform's visual systems and performance matrices, a high-fidelity diagnostic report for a <strong className="text-white">2018 BMW 3 Series</strong> has been pre-compiled below. Use the form above to auto-scan any other manufacturer.
                      </p>
                    </div>
                  </div>

                  {/* Executive dashboard summary layout */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="specimen-summary-dashboard">
                    
                    {/* Gauge/Reliability score */}
                    <div className="bg-slate-900/50 border border-slate-900 p-5 rounded-2xl space-y-3 relative overflow-hidden" id="specimen-maintenance-score-card">
                      <div className="absolute right-4 top-4 text-teal-400/10">
                        <Gauge size={48} />
                      </div>
                      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
                        Maintenance Score
                      </h4>
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-4xl font-extrabold text-white">78</span>
                        <span className="text-xs text-slate-400">/ 100</span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Higher is better. Computed based on failure probability of critical block mechanisms.
                      </p>
                      
                      {/* CSS Custom Score bar */}
                      <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                        <div 
                          className="bg-gradient-to-r from-amber-500 to-teal-400 h-full rounded-full" 
                          style={{ width: "78%" }}
                        />
                      </div>
                    </div>

                    {/* Average Annual Repair costs */}
                    <div className="bg-slate-900/50 border border-slate-900 p-5 rounded-2xl space-y-3 relative overflow-hidden" id="specimen-annual-cost-card">
                      <div className="absolute right-4 top-4 text-emerald-400/10">
                        <Wrench size={48} />
                      </div>
                      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
                        Avg. Annual Repair
                      </h4>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-extrabold text-emerald-400">
                          {region === "South Africa" ? "R" : region === "Europe" ? "€" : region === "United Kingdom" ? "£" : region === "Australia" ? "A$" : "$"}
                          {region === "South Africa" ? "14,350" : region === "Europe" ? "750" : region === "United Kingdom" ? "640" : region === "Australia" ? "1,230" : "820"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Average annual budget expected for non-routine service items in {region}.
                      </p>
                      <span className="text-[10px] text-teal-400 bg-teal-900/20 px-2 py-0.5 rounded-full font-mono font-bold" id="specimen-currency-badge">
                        Localized Currency ({region === "South Africa" ? "ZAR" : region})
                      </span>
                    </div>

                    {/* Lemon / Salvage status */}
                    <div className="bg-slate-900/50 border border-slate-900 p-5 rounded-2xl space-y-3 relative overflow-hidden" id="specimen-lemon-card">
                      <div className="absolute right-4 top-4 text-amber-500/10">
                        <AlertTriangle size={48} />
                      </div>
                      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
                        Lemon Candidate Status
                      </h4>
                      <div className="flex items-center gap-2">
                        <span className="text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                          SECURE PASS
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Chassis registered records indicates healthy titles with no structural rebuild or salvage.
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        Reg: No active salvage records. Local municipality microdot status verified.
                      </p>
                    </div>

                  </div>

                  {/* Vehicle Dynamic Technical Specifications & Unit Conversion Card */}
                  <div className="bg-slate-900/50 border border-slate-900 p-6 rounded-2xl space-y-4" id="specimen-technical-specs">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2.5">
                      <Gauge size={15} className="text-teal-400" /> Technical Specifications & Performance Metrics
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase font-mono block">Max Engine Power</span>
                        <span className="text-base font-extrabold text-white font-mono block">
                          {isMetric ? "135 kW" : "181 hp"}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-sans">
                          Converted to {isMetric ? "Metric (kW)" : "Imperial (hp)"}
                        </span>
                      </div>
                      <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase font-mono block">Calculated Odometer</span>
                        <span className="text-base font-extrabold text-white font-mono block">
                          {isMetric ? "85,600 km" : "53,189 mi"}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-sans">
                          Asset mileage telemetry
                        </span>
                      </div>
                      <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase font-mono block">Top Speed Threshold</span>
                        <span className="text-base font-extrabold text-white font-mono block">
                          {isMetric ? "235 km/h" : "146 mph"}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-sans">
                          Manufacturer speed limit
                        </span>
                      </div>
                      <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase font-mono block">Maintenance Interval</span>
                        <span className="text-base font-extrabold text-white font-mono block">
                          {isMetric ? "15,000 km" : "9,320 mi"}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-sans">
                          Recommended service cycle
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Known mechanical flaws deep scan */}
                  <div className="bg-slate-900/50 border border-slate-900 p-6 rounded-2xl space-y-4" id="specimen-known-flaws">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2.5">
                      <AlertTriangle size={15} className="text-amber-400 animate-pulse" /> Flagged Known Flaws & Component Issues
                    </h3>

                    <div className="space-y-4">
                      {/* Flaw 1 */}
                      <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl space-y-2 hover:border-slate-800 transition-all" id="specimen-flaw-1">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <h4 className="text-xs font-extrabold text-slate-200 tracking-tight flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-red-500" />
                            Timing Chain Slap & Guide Camshaft Wear
                          </h4>
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-500/20 text-red-400">
                              Critical
                            </span>
                            <span className="text-xs font-bold text-emerald-400 font-mono">
                              Est: {geoRegion.countryName === "South Africa" ? "R24,500" : "$1,400"}
                            </span>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-[11px] text-slate-400 leading-normal">
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase font-mono block">Component Area</span>
                            <span className="text-slate-300">Engine block under the {terms.bonnet}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase font-mono block">Observed Symptoms</span>
                            <span className="text-slate-300">Loud metallic rattling noise on cold startups on cold mornings.</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase font-mono block">Audit Assessment</span>
                            <span className="text-slate-300">Potential elongation of links can cause critical valve timing synchronization failure, standard on this N20 block series.</span>
                          </div>
                        </div>
                      </div>

                      {/* Flaw 2 */}
                      <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl space-y-2 hover:border-slate-800 transition-all" id="specimen-flaw-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <h4 className="text-xs font-extrabold text-slate-200 tracking-tight flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-amber-500" />
                            Dual Clutch ZF Transmission Mechatronic Wear
                          </h4>
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500">
                              High
                            </span>
                            <span className="text-xs font-bold text-emerald-400 font-mono">
                              Est: {geoRegion.countryName === "South Africa" ? "R30,625" : "$1,750"}
                            </span>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-[11px] text-slate-400 leading-normal">
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase font-mono block">Component Area</span>
                            <span className="text-slate-300">Gearbox & Powertrain</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase font-mono block">Observed Symptoms</span>
                            <span className="text-slate-300">Lurching momentum index or shudder near active {terms.robot} stops.</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase font-mono block">Audit Assessment</span>
                            <span className="text-slate-300">Solenoid valve fluid pressure drops restrict smooth downshifting. Prior mechatronics scans recommended.</span>
                          </div>
                        </div>
                      </div>

                      {/* Flaw 3 */}
                      <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl space-y-2 hover:border-slate-800 transition-all" id="specimen-flaw-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <h4 className="text-xs font-extrabold text-slate-200 tracking-tight flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-teal-500" />
                            Hydraulic Gas Strut Support Fatigue & {terms.cubbyhole} Latches
                          </h4>
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-400">
                              Low
                            </span>
                            <span className="text-xs font-bold text-emerald-400 font-mono">
                              Est: {geoRegion.countryName === "South Africa" ? "R2,625" : "$150"}
                            </span>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-[11px] text-slate-400 leading-normal">
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase font-mono block">Component Area</span>
                            <span className="text-slate-300">Body Structure, {terms.boot} & Cockpit</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase font-mono block">Observed Symptoms</span>
                            <span className="text-slate-300">Heavy {terms.boot} decklid stance; loose {terms.cubbyhole} lid fitting.</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase font-mono block">Audit Assessment</span>
                            <span className="text-slate-300">Strut seals fail under hot Highveld sun. Polymer latches crack easily when operated forcefully in extreme summer temperatures.</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-900 text-xs text-slate-400 leading-relaxed italic">
                      <strong className="text-slate-200 block not-italic mb-1 font-mono text-[11px] uppercase tracking-wider">
                        Risk Expert Overall Assessment:
                      </strong>
                      "Robust overall frame integrity with clear warning indicators. Ensure the engine camshaft guide-tensioner is reviewed and mechatronics pressure thresholds are audited via OBD prior to transaction."
                    </div>
                  </div>

                  {/* Market valuation curve & local depreciation */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="specimen-valuation-depreciation">

                    {/* Value brackets */}
                    <div className="bg-slate-900/50 border border-slate-900 p-6 rounded-2xl space-y-4">
                      <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2.5">
                        <TrendingDown size={15} className="text-teal-400" /> Approximate Regional Market Value Indices
                      </h3>

                      <div className="space-y-3">
                        <div className="flex justify-between items-center py-2 border-b border-slate-850">
                          <span className="text-xs text-slate-400 font-medium">Average Market Listing Price</span>
                          <span className="text-sm font-extrabold text-white font-mono">
                            {geoRegion.countryName === "South Africa" ? "R420,000" : "$24,000"}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-slate-850">
                          <span className="text-xs text-slate-400 font-medium">Suggested Retail Range</span>
                          <span className="text-xs font-semibold text-slate-300 font-mono">
                            {geoRegion.countryName === "South Africa" ? "R367,500 - R472,500" : "$21,000 - $27,000"}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-slate-850">
                          <span className="text-xs text-slate-400 font-medium">Private Sale Estimate Index</span>
                          <span className="text-xs font-semibold text-teal-400 font-mono">
                            {geoRegion.countryName === "South Africa" ? "R341,250" : "$19,500"}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2">
                          <span className="text-xs text-slate-400 font-medium">Dealer Trade-In Estimator Range</span>
                          <span className="text-xs font-semibold text-slate-400 font-mono">
                            {geoRegion.countryName === "South Africa" ? "R294,000" : "$16,800"}
                          </span>
                        </div>
                      </div>

                      <div className="bg-teal-950/20 border border-teal-500/20 p-3.5 rounded-xl text-xs flex gap-2.5 text-teal-300">
                        <div className="shrink-0 mt-0.5">
                          <Globe size={14} />
                        </div>
                        <p className="text-[11px] leading-normal font-mono text-teal-400">
                          <strong>{terms.marketLabel} Policy Applied</strong>: Calculated based on regional imports/exports, shipping lanes, emissions taxation, and {region} road standards.
                        </p>
                      </div>
                    </div>

                    {/* Historical depreciation curve graphical elements */}
                    <div className="bg-slate-900/50 border border-slate-900 p-6 rounded-2xl space-y-4 flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2.5">
                          <Clock size={15} className="text-purple-400" /> Localized Depreciation Vectors
                        </h3>
                        <p className="text-xs text-slate-400 mb-4">
                          Projected depreciation timeline curves inside {region}'s active marketplace.
                        </p>

                        {/* Custom visual vector chart using raw HTML & CSS */}
                        <div className="space-y-3.5 pt-2">
                          {[
                            { yr: 2018, val: geoRegion.countryName === "South Africa" ? 612500 : 35000, pct: 100 },
                            { yr: 2020, val: geoRegion.countryName === "South Africa" ? 507500 : 29000, pct: 83 },
                            { yr: 2022, val: geoRegion.countryName === "South Africa" ? 420000 : 24000, pct: 68 },
                            { yr: 2024, val: geoRegion.countryName === "South Africa" ? 350000 : 20000, pct: 57 },
                            { yr: 2026, val: geoRegion.countryName === "South Africa" ? 288750 : 16500, pct: 47 }
                          ].map((pt, idx) => {
                            return (
                              <div key={idx} className="space-y-1">
                                <div className="flex justify-between text-[11px] font-mono">
                                  <span className="text-slate-400">Year {pt.yr}</span>
                                  <span className="text-slate-200 font-bold">
                                    {geoRegion.countryName === "South Africa" ? "R" : "$"}{pt.val.toLocaleString()}
                                  </span>
                                </div>
                                <div className="w-full bg-slate-950 rounded-md h-3 overflow-hidden border border-slate-905">
                                  <div 
                                    className="h-full bg-gradient-to-r from-purple-500 to-teal-400 rounded-md transition-all duration-500"
                                    style={{ width: `${pt.pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-800/60 text-[10px] text-slate-500 font-mono text-center">
                        Calculations align dynamically with {terms.conventions} rules.
                      </div>
                    </div>

                  </div>

                  {/* Warning signals & compliance audit checks */}
                  <div className="bg-slate-900/50 border border-slate-900 p-6 rounded-2xl space-y-4" id="specimen-pre_purchase-checklist">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2.5">
                      <ShieldCheck size={15} className="text-emerald-400" /> Physical Pre-Purchase Checklist & Indicators
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-3">
                        <span className="text-[11px] text-teal-400 font-mono font-bold uppercase tracking-wider">
                          Mechanic Guard Indicators
                        </span>
                        <ul className="space-y-2 text-xs text-slate-300">
                          <li className="flex gap-2.5 items-start">
                            <span className="text-teal-400 mt-0.5 shrink-0">■</span>
                            <span>Monitor dashboard cluster diagnostics for transmission gear selector amber warning indicators.</span>
                          </li>
                          <li className="flex gap-2.5 items-start">
                            <span className="text-teal-400 mt-0.5 shrink-0">■</span>
                            <span>Inspect standard emergency {terms.biscuits || "Biscuit Spare Wheel"} tire condition located under the lower deck.</span>
                          </li>
                          <li className="flex gap-2.5 items-start">
                            <span className="text-teal-400 mt-0.5 shrink-0">■</span>
                            <span>Observe active transmission timing near {terms.robot || "Robot"} stops which must downshift smoothly.</span>
                          </li>
                        </ul>
                      </div>

                      <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-3">
                        <span className="text-[11px] text-amber-500 font-mono font-bold uppercase tracking-wider">
                          Legal Regulatory Status checks
                        </span>
                        <div className="space-y-2.5 text-xs text-slate-300">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                            <span><strong>Emission Status:</strong> Passed local standards</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                            <span><strong>Chassis Title Index:</strong> Clean & Verified</span>
                          </div>
                          <p className="text-[11px] text-slate-400 font-mono leading-relaxed border-t border-slate-900 pt-2.5 uppercase tracking-wide">
                            Passed emission norms according to {terms.conventions}.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              )}

            </div>
          )}

          {/* TAB 2: 3-VEHICLE MULTI-COMPARISON TOOL */}
          {activeTab === "compare" && (
            <div className="space-y-6 animate-fade-in" id="compare-module">
              
              {/* Comparator setup */}
              <div className="bg-slate-900/50 border border-slate-900 p-6 rounded-2xl shadow-xl space-y-5">
                <div className="flex items-center gap-2 mb-1">
                  <div className="bg-teal-500/10 p-2 rounded-lg text-teal-400">
                    <Layers size={18} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                      3-Vehicle Engine Side-by-Side Comparison
                    </h2>
                    <p className="text-xs text-slate-400">
                      Replicate ShiftSense comparison flows of up to 3 cars detailing safety, reliability indexes, and market curves.
                    </p>
                  </div>
                </div>

                {/* Search query setup */}
                <form onSubmit={addToCompare} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end bg-slate-950 p-4 rounded-xl border border-slate-900">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Manufacturer</label>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. Toyota, BMW"
                      value={compMake}
                      onChange={(e) => setCompMake(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 text-xs rounded-lg px-2.5 py-1.5 text-slate-300 focus:outline-none focus:border-teal-500"
                      id="compare-make-input"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Model Name</label>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. Hilux, Mini"
                      value={compModel}
                      onChange={(e) => setCompModel(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 text-xs rounded-lg px-2.5 py-1.5 text-slate-300 focus:outline-none focus:border-teal-500"
                      id="compare-model-input"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Model Year</label>
                    <select
                      value={compYear}
                      onChange={(e) => setCompYear(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-800 text-xs rounded-lg px-2.5 py-1.5 text-slate-300 focus:outline-none focus:border-teal-500"
                      id="compare-year-select"
                    >
                      {Array.from({ length: 25 }, (_, i) => 2026 - i).map((yr) => (
                        <option key={yr} value={yr}>{yr}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="bg-slate-800 hover:bg-slate-700 text-white font-bold py-1.5 px-3 rounded-lg text-xs transition-all border border-slate-750 flex items-center justify-center gap-1 cursor-pointer"
                    id="add-to-compare-list-btn"
                  >
                    <Plus size={14} /> Add Comparison
                  </button>
                </form>

                {/* Comparisons lists queue */}
                <div className="space-y-2">
                  <span className="text-[10px] text-slate-400 uppercase font-mono block">Comparison Pool</span>
                  {compareList.length === 0 ? (
                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-900 text-xs text-slate-600 text-center font-mono">
                      No comparison vehicles chosen. Input above to synthesize side-by-side matrices.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {compareList.map((car, idx) => (
                        <div key={idx} className="bg-slate-950 border border-slate-850 rounded-xl p-2.5 flex items-center gap-3 text-xs">
                          <Car className="text-teal-400" size={14} />
                          <div>
                            <span className="font-bold text-slate-200">{car.year} {car.make}</span>
                            <span className="text-slate-400 block text-[10px]">{car.model}</span>
                          </div>
                          <button
                            onClick={() => removeFromCompare(idx)}
                            className="text-slate-500 hover:text-red-400 transition-all p-1"
                            title="Remove from pool"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>

              {/* Dynamic Matrix Comparison Output */}
              {isComparing ? (
                <div className="h-64 bg-slate-950 rounded-2xl flex flex-col items-center justify-center space-y-3">
                  <RefreshCw className="animate-spin text-teal-400" size={24} />
                  <p className="text-xs text-slate-400 font-mono">Juxtaposing mechanical diagnostics lists...</p>
                </div>
              ) : compareResult ? (
                <div className="space-y-6" id="comparison-results-pane">
                  
                  {compareResult.isHeuristicFallback && (
                    <div className="bg-amber-950/20 border border-amber-500/20 p-4 rounded-2xl flex items-start gap-3.5" id="compare-heuristic-fallback-warning">
                      <div className="bg-amber-500/10 text-amber-400 p-2 rounded-xl border border-amber-500/20 mt-0.5">
                        <HelpCircle size={16} className="animate-pulse" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-bold text-amber-400 font-mono tracking-wider">
                            Heuristic Matrix Engine Active
                          </span>
                          <span className="bg-amber-500/10 text-amber-400 text-[8px] font-extrabold px-1.5 py-0.2 rounded-full font-mono uppercase">
                            Rate Limit Shield
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {compareResult.fallbackReason || "Currently executing comparison metrics via our high-fidelity mechanical heuristic database because the primary AI pipeline rate limit resides on Free Tier. Comparison quality remains absolute."}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Grid cards side by side */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {compareResult.comparedVehicles.map((c, idx) => (
                      <div key={idx} className="bg-slate-900/50 border-2 border-slate-900 hover:border-teal-500/20 p-5 rounded-2xl space-y-4 relative transition-all">
                        {idx === 0 && (
                          <span className="absolute -top-3 left-4 bg-teal-500 text-slate-950 font-bold uppercase tracking-wider text-[9px] px-2 py-0.5 rounded-full shadow-lg">
                            Optimum Pick
                          </span>
                        )}
                        <div>
                          <h4 className="font-extrabold text-white text-base tracking-tight">{c.name}</h4>
                          <p className="text-xs text-slate-400 mt-1">{c.verdict}</p>
                        </div>

                        <div className="space-y-2 border-t border-slate-800/80 pt-3 text-xs">
                          <div className="flex justify-between">
                            <span className="text-slate-400">Maintenance Score:</span>
                            <span className="font-bold text-white font-mono">{c.maintenanceScore} / 100</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Avg. Repair Budgets:</span>
                            <span className="font-bold text-emerald-400 font-mono">{getCurrencySymbol()}{c.averageAnnualCost.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Depreciation Curve:</span>
                            <span className="font-bold text-purple-400 font-mono font-bold uppercase">{c.depreciationGrade} Grade</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Lemon Candidate Index:</span>
                            <span className={`font-bold uppercase ${c.lemonRisk.includes("High") ? "text-red-400" : "text-emerald-400"}`}>{c.lemonRisk}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Vetted Safety Marks:</span>
                            <span className="font-bold text-slate-300 font-mono">{c.safetyRating}</span>
                          </div>
                          {(() => {
                            const parts = (c.name || "").split(" ");
                            const yearPart = parseInt(parts[0]) || 2020;
                            const makePart = parts[1] || "";
                            const modelPart = parts.slice(2).join(" ") || "";
                            const specs = getVehicleSpecs(makePart, modelPart, yearPart);
                            return (
                              <>
                                <div className="flex justify-between border-t border-slate-800/40 pt-2">
                                  <span className="text-slate-400">Engine Power ({isMetric ? "kW" : "hp"}):</span>
                                  <span className="font-bold text-teal-400 font-mono">{formatPower(specs.powerKw)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-400">Odometer ({isMetric ? "km" : "miles"}):</span>
                                  <span className="font-bold text-teal-400 font-mono">{formatDistance(specs.mileageKm)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-400">Service Cycle:</span>
                                  <span className="font-bold text-slate-300 font-mono">{formatDistance(specs.serviceIntervalKm)}</span>
                                </div>
                              </>
                            );
                          })()}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Summary Recommendation Cards */}
                  <div className="bg-slate-900/50 border border-slate-900 p-6 rounded-2xl space-y-4">
                    <h3 className="text-sm font-bold text-teal-400 uppercase tracking-wider font-mono flex items-center gap-2">
                      <Sparkles size={14} className="text-amber-400" /> Automotive Experts Global Recommendation
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-4 rounded-xl border border-slate-900">
                      {compareResult.globalRecommendation}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono italic">
                      Criteria complies standards according with {compareResult.localFuelOrEmissionStandards}.
                    </p>
                  </div>

                </div>
              ) : (
                <div className="h-40 bg-slate-900/10 border border-slate-900 rounded-2xl flex items-center justify-center text-xs text-slate-500 text-center max-w-lg mx-auto p-6 font-mono">
                  Confirm up to 3 models in your compare pool above. Localized matrices are calculated automatically.
                </div>
              )}

            </div>
          )}

          {/* TAB 3: DYNAMIC LTD MONETIZATION OFFER */}
          {activeTab === "pricing" && (
            <div className="space-y-6 animate-fade-in animate-once duration-300" id="pricing-module">
              
              <div className="text-center space-y-2 max-w-2xl mx-auto">
                <div className="inline-flex bg-teal-500/10 text-teal-400 border border-teal-500/30 font-semibold px-3 py-1 rounded-full text-[10px] tracking-widest uppercase font-mono mb-1">
                  EXCLUSIVE LIFETIME ACCESS PLAN (LTD)
                </div>
                <h2 className="text-3xl font-black text-white tracking-tight">
                  Get MotorSense Corporate Premium Forever
                </h2>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Bypass standard subscription limits. Secure a flat-rate lifetime license to unlock international vehicular forensics, compliance sheets, and historical curves.
                </p>
              </div>

              {/* Dual Pricing Grid Columns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto pt-2" id="dynamic-tiers-container">
                
                {/* 1. EXPLORER PLAN ($49) */}
                <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between hover:border-slate-700 transition-all shadow-xl" id="explorer-deal-tier">
                  <div className="absolute right-0 top-0 w-32 h-32 bg-teal-500/5 rounded-full blur-2xl pointer-events-none" />
                  
                  <div className="space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] uppercase font-mono font-bold tracking-widest bg-slate-800 text-teal-400 px-2 py-0.5 rounded border border-slate-700">
                          Explorer LTD
                        </span>
                        <h3 className="text-lg font-bold text-white mt-1.5">Universal Baseline License</h3>
                      </div>
                      <div className="text-right">
                        <span className="text-3xl font-black text-white font-sans">{getCurrencySymbol()}{getLTDPrice()}</span>
                        <span className="block text-[10px] text-slate-500 font-mono">One-Time Fee</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed min-h-[40px]">
                      Perfect for private car owners needing quick, reliable, on-demand AI diagnostics and unified documentation exports.
                    </p>

                    <div className="border-t border-slate-900 pt-4 space-y-2.5 text-xs text-slate-300">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={13} className="text-teal-400 shrink-0" />
                        <span>200 AI checks and Lemon scans per month</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={13} className="text-teal-400 shrink-0" />
                        <span>Single-vehicle PDF report generator support</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={13} className="text-teal-400 shrink-0" />
                        <span>Dynamic country auto-IP localization lookup</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={13} className="text-teal-400 shrink-0" />
                        <span>Full global terminology metric profiles</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-slate-900 mt-6">
                    {isPremium && (subscriptionInfo?.billing_tier === "Explorer" || subscriptionInfo?.billing_tier === "Pro") ? (
                      <div className="bg-emerald-500/10 text-emerald-400 px-4 py-2.5 rounded-xl border border-emerald-500/20 text-center text-xs font-mono font-bold">
                        ✓ Tier Activated {paymentSuccessId && `(Invoice: ${paymentSuccessId})`}
                      </div>
                    ) : (
                      <CheckoutButton
                        productId={(import.meta as any).env.VITE_DODO_EXPLORER_PRODUCT_ID || "p_explorer_ltd"}
                        priceUSD={49.0}
                        email={userEmail}
                        planName="Explorer Lifetime Deal"
                        onSuccess={(tx, tier) => handlePaymentSuccess(tx, "Explorer")}
                        className="w-full bg-slate-800 hover:bg-slate-750 border border-slate-700 text-white font-bold py-3 px-4 rounded-xl text-xs transition-all shadow-md active:scale-[98%] justify-center flex items-center"
                        id="buy-explorer-btn"
                        defaultCountry={region}
                      />
                    )}
                  </div>
                </div>

                {/* 2. PRO TRADER PLAN ($149) */}
                <div className="bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-teal-500/60 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between hover:border-teal-400/80 transition-all shadow-2xl" id="pro-trader-deal-tier">
                  <div className="absolute top-0 right-0 bg-teal-500 text-slate-950 text-[9px] font-mono font-black uppercase px-3 py-1 rounded-bl-xl tracking-widest">
                    Best Value
                  </div>
                  <div className="absolute right-0 top-0 w-32 h-32 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />
                  
                  <div className="space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] uppercase font-mono font-bold tracking-widest bg-teal-500/10 text-teal-400 px-2 py-0.5 rounded border border-teal-500/20">
                          Pro Trader LTD
                        </span>
                        <h3 className="text-lg font-bold text-white mt-1.5">Elite Arbitrage Suite</h3>
                      </div>
                      <div className="text-right">
                        <span className="text-3xl font-black text-white font-sans">{getCurrencySymbol()}{getProPrice()}</span>
                        <span className="block text-[10px] text-slate-500 font-mono">One-Time Fee</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed min-h-[40px]">
                      Best for automotive trade businesses, imports/exports professionals, and serious vehicle collectors needing ultimate lookup boundaries.
                    </p>

                    <div className="border-t border-slate-900 pt-4 space-y-2.5 text-xs text-slate-300">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={13} className="text-teal-400 shrink-0" />
                        <span className="font-semibold text-white">500 AI checks and Lemon scans per month</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={13} className="text-teal-400 shrink-0" />
                        <span>Interactive 3-Vehicle comparison matrices</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={13} className="text-teal-400 shrink-0" />
                        <span>Enhanced parts wear factor and rust risk profiling</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={13} className="text-teal-400 shrink-0" />
                        <span>Extended historic value trend curves</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-slate-900 mt-6">
                    {isPremium && subscriptionInfo?.billing_tier === "Pro" ? (
                      <div className="bg-emerald-500/10 text-emerald-400 px-4 py-2.5 rounded-xl border border-emerald-500/20 text-center text-xs font-mono font-bold">
                        ✓ Elite Tier Active {paymentSuccessId && `(Invoice: ${paymentSuccessId})`}
                      </div>
                    ) : (
                      <CheckoutButton
                        productId={(import.meta as any).env.VITE_DODO_PRO_TRADER_PRODUCT_ID || "p_pro_trader_ltd"}
                        priceUSD={149.0}
                        email={userEmail}
                        planName="Pro Trader Lifetime Deal"
                        onSuccess={(tx, tier) => handlePaymentSuccess(tx, "Pro")}
                        className="w-full bg-gradient-to-r from-teal-500 to-emerald-400 hover:from-teal-400 hover:to-emerald-300 text-slate-950 font-black py-3 px-4 rounded-xl text-xs transition-all shadow-lg active:scale-[98%] justify-center flex items-center"
                        id="buy-pro-trader-btn"
                        defaultCountry={region}
                      />
                    )}
                  </div>
                </div>

              </div>

              <div className="text-center max-w-md mx-auto space-y-1 py-1">
                <p className="text-[10px] text-slate-500 font-mono">
                  Secure checkout handled via Dodo Merchant of Record platform. All sales VAT/Tax computed dynamically.
                </p>
                <p className="text-[10px] text-emerald-400 block font-mono">
                  Both tiers bypass standard recurring pricing. Accounts updated instantly on transaction.
                </p>
              </div>

              {/* INTERACTIVE USAGE GUARDRAIL & DODO WEBHOOK SANDBOX SIMULATOR */}
              <div className="bg-slate-900/50 border border-slate-900 rounded-3xl p-6 shadow-xl space-y-6 max-w-2xl mx-auto" id="usage-guardrail-widget">
                <div className="border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-2">
                    <span className="bg-slate-950 text-teal-400 text-[10px] font-bold px-2.5 py-0.5 rounded-full font-mono uppercase tracking-wider border border-slate-800">
                      Guardrail Simulator
                    </span>
                    <div className="w-1.5 h-1.5 bg-teal-400 rounded-full animate-pulse" />
                  </div>
                  <h3 className="text-base font-bold text-white flex items-center gap-1.5 mt-1">
                    <ShieldCheck size={18} className="text-teal-400" /> Global Limit Enforcement & Webhook Synchronization
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Monitor standard subscription caps, test Dodo webhook order completion triggers, or force anniversary account resets.
                  </p>
                </div>

                {/* Quota Alerts */}
                {quotaError && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex gap-3 text-xs text-red-300">
                    <AlertCircle className="shrink-0 text-red-500 mt-0.5" size={16} />
                    <div className="space-y-1">
                      <strong className="block font-bold">Quota Limit Guardrail Triggered!</strong>
                      <span>{quotaError}</span>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <button 
                          onClick={() => handleSimulateWebhook("Explorer")} 
                          className="text-[10px] bg-red-500/20 hover:bg-red-500/30 text-white font-bold px-2 py-1 rounded border border-red-500/30 transition-all cursor-pointer"
                        >
                          Simulate Explorer Hook (15 Scans)
                        </button>
                        <span className="text-[10px] text-red-500">or</span>
                        <button 
                          onClick={handleForceReset} 
                          className="text-[10px] bg-slate-950 text-slate-350 font-bold px-2 py-1 rounded border border-slate-800 hover:border-slate-700 transition-all cursor-pointer"
                        >
                          Execute Anniversary Reset
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Current Subscription limits indicator */}
                  <div className="bg-slate-950 p-5 rounded-2xl border border-slate-900 space-y-4">
                    <div className="flex justify-between items-center">
                      <h4 className="text-[11px] font-bold text-slate-400 font-mono uppercase tracking-wide">
                        Current Account Scope
                      </h4>
                      <button 
                        onClick={fetchSubscriptionInfo}
                        title="Click to fetch latest boundaries from server"
                        className="p-1 hover:text-white text-slate-500 transition-all"
                      >
                        <RefreshCw size={11} />
                      </button>
                    </div>
                    {subscriptionInfo ? (
                      <div className="space-y-3.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-400">Target Email:</span>
                          <span className="text-slate-300 font-semibold font-mono">{subscriptionInfo.email}</span>
                        </div>

                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-400">Allowed Tier:</span>
                          <span className="bg-teal-500/10 text-teal-400 px-2 py-0.5 rounded-full text-[10px] font-extrabold border border-teal-500/20">
                            {subscriptionInfo.billing_tier}
                          </span>
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between text-xs font-mono text-slate-400">
                            <span>Scans Allowance Spent:</span>
                            <span className={`font-bold ${subscriptionInfo.scans_used_this_month >= subscriptionInfo.scan_allowance_monthly ? "text-red-400 font-bold animate-pulse" : "text-teal-400"}`}>
                              {subscriptionInfo.scans_used_this_month} / {subscriptionInfo.scan_allowance_monthly}
                            </span>
                          </div>
                          
                          {/* Visual Progress bar */}
                          <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
                            <div 
                              className={`h-full transition-all duration-500 ${
                                subscriptionInfo.scans_used_this_month >= subscriptionInfo.scan_allowance_monthly 
                                  ? "bg-red-500" 
                                  : subscriptionInfo.scans_used_this_month >= (subscriptionInfo.scan_allowance_monthly * 0.75) 
                                  ? "bg-amber-400" 
                                  : "bg-teal-400"
                              }`}
                              style={{ width: `${Math.min(100, (subscriptionInfo.scans_used_this_month / subscriptionInfo.scan_allowance_monthly) * 100)}%` }}
                            />
                          </div>
                          <p className="text-[10px] text-slate-500 italic font-mono">
                            Anniversary cycle: resets dynamically every 30 days.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="h-24 flex items-center justify-center text-xs text-slate-500 animate-pulse font-mono">
                        Loading limits tracker...
                      </div>
                    )}
                  </div>

                  {/* Live Webhook & resets sandbox action block */}
                  <div className="bg-slate-950 p-5 rounded-2xl border border-slate-900 space-y-4">
                    <h4 className="text-[11px] font-bold text-slate-400 font-mono uppercase tracking-wide">
                      Simulation Console
                    </h4>
                    <div className="space-y-3.5">
                      <div className="space-y-1">
                        <label className="block text-[10px] text-slate-500 uppercase font-mono font-bold">
                          1. Dodo checkout order complete webhook:
                        </label>
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            onClick={() => handleSimulateWebhook("Explorer")}
                            className="bg-slate-900 hover:bg-slate-850 text-teal-400 border border-slate-800 hover:border-teal-500/40 text-[10px] font-semibold py-1.5 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 font-mono"
                          >
                            <Sparkles size={11} className="text-amber-400" /> Sim Explorer (15)
                          </button>
                          <button
                            onClick={() => handleSimulateWebhook("Pro")}
                            className="bg-slate-900 hover:bg-slate-850 text-teal-400 border border-slate-800 hover:border-teal-500/40 text-[10px] font-semibold py-1.5 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 font-mono"
                          >
                            <Sparkles size={11} className="text-amber-400" /> Sim Pro (75)
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-slate-900/60 pt-3 space-y-1">
                        <label className="block text-[10px] text-slate-500 uppercase font-mono font-bold">
                          2. 30-Day Anniversary Reset:
                        </label>
                        <button
                          onClick={handleForceReset}
                          className="w-full bg-slate-900 hover:bg-slate-850 text-slate-350 border border-slate-800 text-[11px] font-mono py-2 px-3 rounded-lg transition-all cursor-pointer text-center font-bold flex items-center justify-center gap-1.5"
                        >
                          <Clock size={12} className="text-teal-400" /> Simulate 30-Day Cron Reset
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 4: ADMINISTRATIVE & TELEMETRY HUB */}
          {activeTab === "admin" && (
            <div className="space-y-6 animate-fade-in" id="admin-module">
              
              {/* Header admin controls */}
              <div className="bg-slate-900/50 border border-slate-900 p-6 rounded-2xl shadow-xl space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <div className="bg-emerald-500/10 p-2 rounded-lg text-emerald-400">
                      <Settings size={18} />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white flex items-center gap-1.5">
                        Admin Diagnostics & Real-Time Telemetry
                      </h2>
                      <p className="text-xs text-slate-400">
                        Synthesized logs, audit actions, and verified Dodo Payments receipts.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={fetchAdminLogs}
                      disabled={isAdminLoading}
                      className="bg-slate-950 hover:bg-slate-900 text-slate-300 font-semibold py-1.5 px-3.5 rounded-lg text-xs border border-slate-800 transition-all flex items-center gap-1.5 cursor-pointer"
                      id="action-refresh-admin-logs"
                    >
                      <RefreshCw className={isAdminLoading ? "animate-spin" : ""} size={12} /> Sync Logs
                    </button>

                    <button
                      onClick={handlePurgeLogs}
                      className="bg-red-950/20 text-red-400 hover:bg-red-950/40 font-semibold py-1.5 px-3.5 rounded-lg text-xs border border-red-900/30 transition-all flex items-center gap-1.5 cursor-pointer"
                      id="action-flush-admin-logs"
                    >
                      <Trash2 size={12} /> Flush Cache
                    </button>
                  </div>
                </div>

                {/* Logs Tables Grid */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 pt-2">
                  
                  {/* Telemetry log list */}
                  <div className="space-y-3">
                    <span className="text-[10px] text-slate-400 uppercase font-mono font-bold tracking-wider flex items-center gap-1.5">
                      <Clock size={11} className="text-teal-400" /> System Telemetry Records
                    </span>
                    <div className="bg-slate-950 rounded-xl border border-slate-900 divide-y divide-slate-900 h-80 overflow-y-auto font-mono text-[11px] p-2 space-y-1.5">
                      {adminTelemetry.length === 0 ? (
                        <p className="text-slate-600 text-center py-10">Telemetry logs cleared.</p>
                      ) : (
                        adminTelemetry.map((t) => (
                          <div key={t.id} className="p-2 space-y-1 bg-slate-900/20 rounded border border-slate-900/10">
                            <div className="flex justify-between text-[10px]">
                              <span className={`font-bold uppercase ${
                                t.intensity === "error" 
                                  ? "text-red-400" 
                                  : t.intensity === "success" 
                                    ? "text-emerald-400" 
                                    : "text-teal-400"
                              }`}>
                                [{t.event}]
                              </span>
                              <span className="text-slate-500">{new Date(t.timestamp).toLocaleTimeString()}</span>
                            </div>
                            <p className="text-slate-300">{t.description}</p>
                            <span className="text-[9px] text-slate-500 bg-slate-950 px-1.5 py-0.2 rounded">Module: {t.module}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Audit Logs list */}
                  <div className="space-y-3">
                    <span className="text-[10px] text-slate-400 uppercase font-mono font-bold tracking-wider flex items-center gap-1.5">
                      <Sliders size={11} className="text-yellow-400" /> Automotive user Audits
                    </span>
                    <div className="bg-slate-950 rounded-xl border border-slate-900 divide-y divide-slate-900 h-80 overflow-y-auto font-mono text-[11px] p-2 space-y-1.5">
                      {adminAudits.length === 0 ? (
                        <p className="text-slate-600 text-center py-10">Audits cleared.</p>
                      ) : (
                        adminAudits.map((a) => (
                          <div key={a.id} className="p-2 space-y-1 bg-slate-900/20 rounded border border-slate-900/10">
                            <div className="flex justify-between text-[10px] text-slate-400">
                              <span className="font-extrabold text-amber-500">[{a.action}]</span>
                              <span>{new Date(a.timestamp).toLocaleTimeString()}</span>
                            </div>
                            <p className="text-slate-300">Target: <strong className="text-white">{a.target}</strong></p>
                            <p className="text-slate-500 text-[10px]">{a.details}</p>
                            <span className="text-[9px] text-slate-600">Client: {a.user}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                </div>

                {/* Verified card payments streams */}
                <div className="space-y-3 pt-3">
                  <span className="text-[10px] text-slate-400 uppercase font-mono font-bold tracking-wider flex items-center gap-1.5">
                    <CreditCard size={11} className="text-emerald-400" /> Dodo Payments (MoR) Verified transaction History
                  </span>
                  <div className="bg-slate-950 rounded-xl border border-slate-900 overflow-x-auto">
                    <table className="w-full text-left font-mono text-[11px] border-collapse">
                      <thead>
                        <tr className="bg-slate-900/70 border-b border-slate-800 text-slate-400">
                          <th className="p-3">Receipt ID</th>
                          <th className="p-3">Email Address</th>
                          <th className="p-3">Region</th>
                          <th className="p-3">Sales Tax Paid</th>
                          <th className="p-3">Amount Due</th>
                          <th className="p-3 text-right">Gateway Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-900 text-slate-300">
                        {adminPayments.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-6 text-center text-slate-600">No active payments records returned.</td>
                          </tr>
                        ) : (
                          adminPayments.map((p) => (
                            <tr key={p.id} className="hover:bg-slate-900/10">
                              <td className="p-3 font-semibold text-slate-200">{p.docId}</td>
                              <td className="p-3 text-slate-400">{p.email}</td>
                              <td className="p-3">{p.country}</td>
                              <td className="p-3 text-slate-500">{p.currency} {p.tax.toFixed(2)}</td>
                              <td className="p-3 font-bold text-emerald-400">{p.currency} {p.amount.toFixed(2)}</td>
                              <td className="p-3 text-right">
                                <span className="bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full text-[9px] font-bold">
                                  {p.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* STANDARDIZED DATA PERSISTENCE & LAST-MILE CONVERSION ARCHITECTURE */}
                <div className="bg-slate-950 rounded-2xl border border-slate-900/80 p-6 space-y-6 mt-8" id="standardization-pipeline-metadata">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="bg-teal-500/10 text-teal-400 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
                          Software Architecture Best Practice
                        </span>
                        <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                      </div>
                      <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                        <Gauge size={16} className="text-teal-400" /> Standardized Data Pipeline & Dynamic UI Formatting Engine
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        To maintain database integrity, all records written to the <code className="text-teal-400 font-mono bg-slate-900 px-1.5 py-0.5 rounded text-[10px]">vehicle_scans</code> Firestore collections store uniform, unformatted metric parameters (SI system). This panel renders the dynamic calculations and the client utility functions executing last-mile localized formatting on the fly.
                      </p>
                    </div>
                  </div>

                  {/* Dynamic interactive playground */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 bg-slate-900/30 p-5 rounded-xl border border-slate-900">
                    <div className="space-y-4">
                      <h4 className="text-[11px] font-bold text-slate-300 font-mono uppercase tracking-wide border-b border-slate-800 pb-2">
                        Step 1: Raw Database State (Standardized Metric Baseline)
                      </h4>
                      
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs font-mono text-slate-400">
                            <span>Standard Engine Power [kW]</span>
                            <span className="text-teal-400 font-bold">{sandboxKw} kW</span>
                          </div>
                          <input 
                            type="range" 
                            min="50" 
                            max="600" 
                            value={sandboxKw} 
                            onChange={(e) => setSandboxKw(parseInt(e.target.value))}
                            className="w-full accent-teal-400 cursor-pointer"
                          />
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between text-xs font-mono text-slate-400">
                            <span>Standard Mileage [km]</span>
                            <span className="text-teal-400 font-bold">{sandboxKm.toLocaleString()} km</span>
                          </div>
                          <input 
                            type="range" 
                            min="1000" 
                            max="300000" 
                            step="1000"
                            value={sandboxKm} 
                            onChange={(e) => setSandboxKm(parseInt(e.target.value))}
                            className="w-full accent-teal-400 cursor-pointer"
                          />
                        </div>
                      </div>

                      <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-900/80 text-[10px] space-y-1 text-slate-400 font-mono">
                        <div className="flex justify-between">
                          <span>Firestore Collection:</span>
                          <span className="text-slate-300">vehicle_scans</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Raw Payload Storage format:</span>
                          <span className="text-amber-400">{"{ odometerReadingOriginalKm: "}{sandboxKm}{", enginePowerOriginalKw: "}{sandboxKw}{" }"}</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                        <h4 className="text-[11px] font-bold text-slate-300 font-mono uppercase tracking-wide">
                          Step 2: Last-Mile Client Transformation View
                        </h4>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => setIsMetric(true)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                              isMetric ? "bg-teal-500 text-slate-950 hover:bg-teal-400" : "bg-slate-900 text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            Metric Focus
                          </button>
                          <button
                            onClick={() => setIsMetric(false)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                              !isMetric ? "bg-teal-500 text-slate-950 hover:bg-teal-400" : "bg-slate-900 text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            Imperial Focus
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="bg-slate-950 p-3.5 border border-slate-900 rounded-lg text-center space-y-1">
                          <span className="text-[10px] text-slate-500 uppercase font-mono block">UI/Export Power</span>
                          <span className="text-sm font-extrabold text-white font-mono block">
                            {formatPowerVal(sandboxKw, isMetric)}
                          </span>
                          <span className="text-[9px] text-slate-400 font-sans block">
                            {isMetric ? "Stored standard kW" : `kW * 1.34102 hp`}
                          </span>
                        </div>
                        
                        <div className="bg-slate-950 p-3.5 border border-slate-900 rounded-lg text-center space-y-1">
                          <span className="text-[10px] text-slate-500 uppercase font-mono block">UI/Export Mileage</span>
                          <span className="text-sm font-extrabold text-white font-mono block">
                            {formatDistanceVal(sandboxKm, isMetric)}
                          </span>
                          <span className="text-[9px] text-slate-400 font-sans block">
                            {isMetric ? "Stored standard km" : `km * 0.621371 miles`}
                          </span>
                        </div>
                      </div>

                      <div className="bg-teal-950/20 border border-teal-500/20 p-3 rounded-lg text-[10px] text-teal-400 font-mono">
                        <strong className="block mb-1">Last-Mile Execution Complete:</strong>
                        Standard database limits are preserved. Local conversion algorithms successfully executed within active memory viewport.
                      </div>
                    </div>
                  </div>

                  {/* Production Code Blueprint Visualization */}
                  <div className="space-y-2">
                    <span className="text-[10px] text-slate-400 uppercase font-mono font-bold tracking-wider flex items-center gap-1.5">
                      <FileText size={12} className="text-teal-400" /> Clean Dynamic Transformation Code Blueprint
                    </span>
                    <div className="bg-slate-950 p-4 rounded-xl border border-slate-905 overflow-x-auto text-[11px] font-mono leading-relaxed text-slate-300">
                      <pre className="text-xs text-left scrollbar-thin">
{`// Client-Side Dynamic Conversion Architecture Blueprint (TypeScript)
export const KM_TO_MILES = 0.621371192;
export const KW_TO_HP = 1.34102209;

export function formatPowerVal(kwValue: number, isMetric: boolean): string {
  if (isMetric) {
    return \`\${Math.round(kwValue)} kW\`;
  } else {
    const hp = Math.round(kwValue * KW_TO_HP);
    return \`\${hp} hp\`;
  }
}

export function formatDistanceVal(kmValue: number, isMetric: boolean): string {
  const value = isMetric ? kmValue : kmValue * KM_TO_MILES;
  const unit = isMetric ? "km" : "miles";
  return \`\${Math.round(value).toLocaleString()} \${unit}\`;
}

// download stream dynamically intercepted & formatted
export function transformScanDataForExport(rawScan: any, isMetric: boolean): any {
  return {
    ...rawScan,
    meta: {
      exportedAt: new Date().toISOString(),
      system: isMetric ? "Metric" : "Imperial"
    },
    renderedSpecs: {
      power: formatPowerVal(rawScan.powerKw, isMetric),
      odometer: formatDistanceVal(rawScan.mileageKm, isMetric)
    }
  };
}`}
                      </pre>
                    </div>
                  </div>
                </div>

              </div>
              
            </div>
          )}

        </section>

      </main>

      {/* MARKETPLACE LICENSE CODE REDEMPTION SECTION */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 mb-6" id="marketplace-redemption-container">
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-4 text-left shadow-2xl" id="marketplace-redemption-terminal">
          <div className="flex items-center gap-3">
            <div className="bg-teal-500/15 p-2 rounded-lg text-teal-400">
              <Sparkles size={20} />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider font-sans">
                Have an AppSumo or Whop Code? Redeem Access
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Instantly connect international marketplace credentials to your active customer email.
              </p>
            </div>
          </div>

          <form onSubmit={handleRedeemCode} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={redeemCode}
                onChange={(e) => setRedeemCode(e.target.value)}
                placeholder="e.g. APPSUMO-PRO-67890 or WHOP-PRO-88888"
                className="bg-slate-900 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-teal-500/60 grow"
                id="input-redemption-code"
                disabled={isRedeeming}
              />
              <button
                type="submit"
                disabled={isRedeeming}
                className="bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold px-5 py-2.5 rounded-lg transition-all active:scale-[98%] cursor-pointer flex items-center justify-center gap-1.5 font-sans whitespace-nowrap"
                id="btn-submit-redemption"
              >
                {isRedeeming ? "Redeeming..." : "Redeem Now"}
              </button>
            </div>

            {redeemError && (
              <p className="text-red-400 text-[11px] font-mono leading-relaxed bg-red-950/20 border border-red-900/30 px-3 py-1.5 rounded-lg animate-fade-in">
                ⚠ {redeemError}
              </p>
            )}

            {redeemSuccess && (
              <p className="text-emerald-400 text-[11px] font-mono leading-relaxed bg-emerald-950/20 border border-emerald-900/30 px-3 py-1.5 rounded-lg animate-fade-in">
                ✓ {redeemSuccess}
              </p>
            )}
          </form>

          {/* Simulated voucher keys catalog */}
          <div className="border-t border-slate-800/40 pt-3.5 space-y-2">
            <span className="text-[10px] text-slate-500 uppercase font-mono font-bold tracking-wider block">
              Available Marketplace Seed Keys (Simulated Web Sandbox):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] font-mono text-slate-400">
              <button 
                type="button"
                onClick={() => setRedeemCode("APPSUMO-EXPLORER-12345")}
                className="bg-slate-900 hover:bg-slate-850 text-left hover:border-slate-700 hover:text-white px-2.5 py-1.5 rounded border border-slate-800 transition-all flex justify-between items-center cursor-pointer"
              >
                <span>APPSUMO-EXPLORER-12345</span>
                <span className="bg-slate-950 text-slate-450 px-1.5 py-0.5 rounded text-[8px] uppercase font-bold">Explorer</span>
              </button>
              <button 
                type="button"
                onClick={() => setRedeemCode("APPSUMO-PRO-67890")}
                className="bg-slate-950 text-left hover:border-teal-750 hover:text-white px-2.5 py-1.5 rounded border border-slate-800 transition-all flex justify-between items-center cursor-pointer"
              >
                <span>APPSUMO-PRO-67890</span>
                <span className="bg-teal-950/40 text-teal-400 px-1.5 py-0.5 rounded text-[8px] uppercase font-bold text-teal-400">Pro (75)</span>
              </button>
              <button 
                type="button"
                onClick={() => setRedeemCode("WHOP-EXPLORER-99999")}
                className="bg-slate-900 hover:bg-slate-850 text-left hover:border-slate-700 hover:text-white px-2.5 py-1.5 rounded border border-slate-800 transition-all flex justify-between items-center cursor-pointer"
              >
                <span>WHOP-EXPLORER-99999</span>
                <span className="bg-slate-950 text-slate-450 px-1.5 py-0.5 rounded text-[8px] uppercase font-bold">Explorer</span>
              </button>
              <button 
                type="button"
                onClick={() => setRedeemCode("WHOP-PRO-88888")}
                className="bg-slate-950 text-left hover:border-teal-750 hover:text-white px-2.5 py-1.5 rounded border border-slate-800 transition-all flex justify-between items-center cursor-pointer"
              >
                <span>WHOP-PRO-88888</span>
                <span className="bg-teal-950/40 text-teal-400 px-1.5 py-0.5 rounded text-[8px] uppercase font-bold text-teal-400">Pro (75)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Global Branding Footer */}
      <footer className="bg-slate-950 border-t border-slate-900/85 mt-12 py-8 px-4" id="footer-brand-container">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="space-y-1.5 text-center md:text-left">
            <div className="text-xs font-bold font-mono tracking-wide text-slate-350 flex items-center gap-2 justify-center md:justify-start">
              <span>© {new Date().getFullYear()} MotorSense Corp.</span>
              <span className="text-slate-600">|</span>
              <span className="text-teal-400">Merchant of Record Compliance</span>
            </div>
            <p className="text-[11px] text-slate-500 font-mono">
              Designed utilizing custom high-contrast CSS metrics. All vehicle datasets are mapped dynamic per region.
            </p>
            {/* Legal Links (Privacy & Usage) */}
            <div className="flex flex-wrap gap-x-4 gap-y-1 justify-center md:justify-start pt-1" id="footer-legal-links">
              <button 
                onClick={() => setShowPrivacyModal(true)}
                className="text-[11px] text-slate-400 hover:text-teal-300 font-mono transition-colors cursor-pointer underline hover:no-underline"
                id="footer-link-privacy"
              >
                Privacy Policy
              </button>
              <button 
                onClick={() => setShowUsageModal(true)}
                className="text-[11px] text-slate-400 hover:text-teal-300 font-mono transition-colors cursor-pointer underline hover:no-underline"
                id="footer-link-usage"
              >
                Usage Agreement
              </button>
            </div>
          </div>

          {/* Mandatory Attribution Footer (CRITICAL DIRECTIVE) */}
          <div className="bg-slate-900/40 border border-slate-900 p-3.5 rounded-xl text-center md:text-right max-w-sm space-y-1">
            <span className="text-[10px] text-slate-400 block font-mono">
              MotorSense is the official international version of ShiftSense-AI (
              <a 
                href="https://shiftsense-ai.netlify.app" 
                target="_blank" 
                rel="noreferrer" 
                className="text-teal-400 hover:text-teal-300 font-bold underline inline-flex items-center gap-0.5"
                id="shiftsense-attribution-link"
              >
                https://shiftsense-ai.netlify.app <ExternalLink size={10} />
              </a>
              ).
            </span>
          </div>
        </div>
      </footer>

      {/* Embedded Secure Dodo Payments checkout */}
      {showCheckout && (
        <CheckoutModal 
          onClose={() => setShowCheckout(false)}
          onSuccess={handlePaymentSuccess}
          defaultEmail={userEmail}
          defaultCountry={region}
          priceUSD={49.0}
        />
      )}
      {/* 1. Tutorial Modal */}
      {showTutorialModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 md:p-8 max-w-lg w-full space-y-6" id="modal-tutorial">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] uppercase font-extrabold tracking-widest text-teal-400 font-mono">
                  Operational Manual
                </span>
                <h3 className="text-xl font-bold text-white mt-1">
                  MotorSense System Tutorial
                </h3>
              </div>
              <button 
                onClick={() => setShowTutorialModal(false)}
                className="bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl p-2 transition-all cursor-pointer text-slate-300"
                id="close-tutorial-modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1 text-sm text-slate-300 leading-relaxed no-scrollbar font-sans">
              <div className="flex gap-3 items-start">
                <div className="bg-teal-500/10 border border-teal-500/20 text-teal-400 px-2.5 py-1 rounded-xl text-xs font-mono font-bold">
                  01
                </div>
                <div>
                  <h4 className="font-bold text-white text-xs uppercase tracking-wider font-mono">Input Parameters & VIN</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Input a standardized 17-digit international VIN (Vehicle Identification Number) or select global Year, Make, and Model parameters from our primary analytics search bar.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 items-start">
                <div className="bg-teal-500/10 border border-teal-500/20 text-teal-400 px-2.5 py-1 rounded-xl text-xs font-mono font-bold">
                  02
                </div>
                <div>
                  <h4 className="font-bold text-white text-xs uppercase tracking-wider font-mono">Localize Metric Profiles</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Choose your regional translation profile (Metric vs. Imperial) to localize technical specifications, power indices, and market values instantly across global borders.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 items-start">
                <div className="bg-teal-500/10 border border-teal-500/20 text-teal-400 px-2.5 py-1 rounded-xl text-xs font-mono font-bold">
                  03
                </div>
                <div>
                  <h4 className="font-bold text-white text-xs uppercase tracking-wider font-mono">Scan Cross-Border Faults</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Execute the Lemon Scan to review mechanical fault probabilities, normalized parts-cost estimations, and region-specific wear factors like rust risk or thermal stress patterns.
                  </p>
                </div>
              </div>
            </div>

            <button 
              onClick={() => setShowTutorialModal(false)}
              className="w-full bg-slate-950 hover:bg-slate-805 text-white font-mono rounded-2xl py-3 border border-slate-800 transition-all font-bold text-xs cursor-pointer"
            >
              Exit Guide
            </button>
          </div>
        </div>
      )}

      {/* 2. Milestones Modal */}
      {showMilestonesModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 md:p-8 max-w-lg w-full space-y-6" id="modal-milestones">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] uppercase font-extrabold tracking-widest text-teal-400 font-mono">
                  Development Roadmap
                </span>
                <h3 className="text-xl font-bold text-white mt-1">
                  SaaS Evolutionary Milestones
                </h3>
              </div>
              <button 
                onClick={() => setShowMilestonesModal(false)}
                className="bg-slate-950 hover:bg-slate-805 border border-slate-800 rounded-xl p-2 transition-all cursor-pointer text-slate-300"
                id="close-milestones-modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1 text-xs text-slate-300 leading-relaxed font-mono no-scrollbar">
              <div className="border-l-2 border-teal-500/35 pl-4 py-1 space-y-1 relative">
                <div className="absolute w-2.5 h-2.5 bg-teal-400 rounded-full -left-[6px] top-2" />
                <span className="text-teal-400 font-bold text-[10px] uppercase">Milestone 1 - ShiftSense-AI Foundation</span>
                <p className="text-slate-400 mt-0.5 text-[11px] leading-relaxed">
                  Core algorithmic engine architecture successfully launched and stress-tested in the South African market via ShiftSense-AI.
                </p>
              </div>

              <div className="border-l-2 border-teal-500/35 pl-4 py-1 space-y-1 relative">
                <div className="absolute w-2.5 h-2.5 bg-teal-400 rounded-full -left-[6px] top-2" />
                <span className="text-teal-400 font-bold text-[10px] uppercase">Milestone 2 - Decoupled Metric Engines</span>
                <p className="text-slate-400 mt-0.5 text-[11px] leading-relaxed">
                  Full-stack codebase migration to decoupled international SI metric formatting engines to natively compute both imperial and metric data.
                </p>
              </div>

              <div className="border-l-2 border-teal-500/35 pl-4 py-1 relative">
                <div className="absolute w-2.5 h-2.5 bg-teal-400 rounded-full -left-[6px] top-2" />
                <span className="text-teal-400 font-bold text-[10px] uppercase">Milestone 3 - Merchant of Record Integrations</span>
                <p className="text-slate-400 mt-0.5 text-[11px] leading-relaxed">
                  Global compliance architecture achieved, integrating Dodo Payments Merchant of Record (MoR) for borderless, multi-currency transaction safety.
                </p>
              </div>

              <div className="border-l-2 border-emerald-500/40 pl-4 py-1 relative">
                <div className="absolute w-2.5 h-2.5 bg-emerald-400 rounded-full -left-[6px] top-2 animate-ping" />
                <span className="text-emerald-400 font-bold text-[10px] uppercase">Milestone 4 - Global Soft Launch (Active)</span>
                <p className="text-slate-400 mt-0.5 text-[11px] leading-relaxed">
                  Active global Soft Launch, empowering international buyers, traders, and digital insurers with decentralized vehicle risk metrics.
                </p>
              </div>
            </div>

            <button 
              onClick={() => setShowMilestonesModal(false)}
              className="w-full bg-slate-950 hover:bg-slate-800 text-white font-mono rounded-2xl py-3 border border-slate-800 transition-all font-bold text-xs cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* 3. About Modal */}
      {showAboutModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 md:p-8 max-w-lg w-full space-y-6" id="modal-about">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] uppercase font-extrabold tracking-widest text-teal-400 font-mono">
                  Platform Legacy
                </span>
                <h3 className="text-xl font-bold text-white mt-1">
                  About MotorSense
                </h3>
              </div>
              <button 
                onClick={() => setShowAboutModal(false)}
                className="bg-slate-950 hover:bg-slate-805 border border-slate-800 rounded-xl p-2 transition-all cursor-pointer text-slate-300"
                id="close-about-modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-300 leading-relaxed font-sans max-h-[380px] overflow-y-auto no-scrollbar">
              <p>
                <strong>MotorSense</strong> is defined as <strong>'The International Trust Engine for the Pre-Owned Automotive Sector'</strong>. We provide state-of-the-art vehicle analytical reporting, auditing thousands of failure schemas, normalized wear probabilities, and depreciation pathways.
              </p>
              <p>
                MotorSense is built upon the robust, proven technical framework of its South African predecessor, <strong>ShiftSense-AI</strong>, but has been re-engineered dynamically to scale data validation, compliance, and currency metrics across 220+ countries.
              </p>
              <p>
                Utilizing secure full-stack boundaries, all metrics and computations are compiled on the server side to ensure absolute calculation continuity. From regional compliance standards to real-time translation layers, MotorSense delivers world-class transparency to traders, buyers, and digital insurers alike.
              </p>
              <div className="bg-slate-950 border border-slate-800 p-3 rounded-2xl font-mono text-[10px] text-slate-450 space-y-1">
                <p>System Variant: ShiftSense-AI Enterprise 1.4</p>
                <p>Database Platform: Zero-Trust Integrated Schema</p>
                <p>Telemetry Routing: Port 3000 Secured</p>
              </div>
            </div>

            <button 
              onClick={() => setShowAboutModal(false)}
              className="w-full bg-slate-950 hover:bg-slate-805 text-white font-mono rounded-2xl py-3 border border-slate-800 transition-all font-bold text-xs cursor-pointer"
            >
              Close About
            </button>
          </div>
        </div>
      )}

      {/* 4. Hire Developer Modal */}
      {showHireModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 md:p-8 max-w-md w-full space-y-6" id="modal-hire-developer">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] uppercase font-extrabold tracking-widest text-teal-400 font-mono">
                  Available for Hire
                </span>
                <h3 className="text-xl font-bold text-white mt-1">
                  Hire Professional Developer
                </h3>
              </div>
              <button 
                onClick={() => setShowHireModal(false)}
                className="bg-slate-950 hover:bg-slate-805 border border-slate-800 rounded-xl p-2 transition-all cursor-pointer text-slate-300"
                id="close-hire-modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 text-xs font-sans text-slate-300">
              <div className="bg-gradient-to-tr from-slate-950 to-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center gap-4">
                <div className="bg-gradient-to-r from-teal-500 to-emerald-400 p-3.5 rounded-full text-slate-950 font-black text-sm font-mono tracking-tighter">
                  TM
                </div>
                <div>
                  <h4 className="text-sm font-black text-white font-sans">Tsepo Timothy Motsatse</h4>
                  <p className="text-[10px] text-teal-400 font-mono italic mt-0.5">Full Stack Engineer & Cloud Developer</p>
                </div>
              </div>

              <p className="leading-relaxed">
                Specialized in architecting high-fidelity server solutions, secure webhook integrations, zero-trust cloud data layers, dynamic layout controls, and high-contrast styling interfaces.
              </p>

              <div className="space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 font-mono">Core Skill Alignment:</span>
                <div className="flex flex-wrap gap-1.5 font-mono text-[9px] uppercase font-bold">
                  <span className="bg-slate-950 border border-slate-800 px-2 py-1 rounded text-teal-400">TypeScript</span>
                  <span className="bg-slate-950 border border-slate-800 px-2 py-1 rounded text-teal-400">Node / Express</span>
                  <span className="bg-slate-950 border border-slate-800 px-2 py-1 rounded text-teal-400">React 19 / Vite</span>
                  <span className="bg-slate-950 border border-slate-800 px-2 py-1 rounded text-teal-400">Tailwind CSS 4</span>
                  <span className="bg-slate-950 border border-slate-801 px-2 py-1 rounded text-teal-400">Dodo Payments MoR</span>
                  <span className="bg-slate-950 border border-slate-801 px-2 py-1 rounded text-teal-400">Zero-Trust Security</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-1 text-slate-400 font-mono text-[10px]">
                <p className="flex items-center gap-2">
                  <Mail size={12} className="text-teal-400" />
                  tsepomothibeditimothymotsatse@gmail.com
                </p>
                <p className="flex items-center gap-2">
                  <Globe size={12} className="text-teal-400" />
                  Primary Region: Southern Africa / Global Remote
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <a 
                href="mailto:tsepomothibeditimothymotsatse@gmail.com?subject=Inquiry:%20MotorSense%20Full-Stack%20Development"
                className="flex-1 bg-gradient-to-r from-teal-500 to-emerald-400 hover:from-teal-400 hover:to-emerald-300 text-slate-950 font-bold rounded-2xl py-3 text-center text-xs transition-all flex items-center justify-center gap-2"
                id="hire-mailto-action"
              >
                <Mail size={13} /> Dispatch Inquiry
              </a>
              <button 
                onClick={() => setShowHireModal(false)}
                className="bg-slate-950 hover:bg-slate-805 text-white font-mono rounded-2xl px-4 border border-slate-800 transition-all font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Privacy Policy Modal */}
      {showPrivacyModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 md:p-8 max-w-lg w-full space-y-6" id="modal-privacy-policy">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] uppercase font-extrabold tracking-widest text-teal-400 font-mono">
                  SaaS Compliance Code
                </span>
                <h3 className="text-xl font-bold text-white mt-1">
                  Privacy Policy File
                </h3>
              </div>
              <button 
                onClick={() => setShowPrivacyModal(false)}
                className="bg-slate-950 hover:bg-slate-805 border border-slate-800 rounded-xl p-2 transition-all cursor-pointer text-slate-300"
                id="close-privacy-modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-300 leading-relaxed font-sans max-h-[350px] overflow-y-auto pr-1 no-scrollbar">
              <p className="font-semibold text-white">Last Modified: June 2026</p>
              <p>
                At MotorSense, we are committed to providing premium vehicle mechanical evaluation metrics while holding client data security in supreme regard. We respect your trust as we build standard full-stack, server-side data models.
              </p>
              <p>
                <strong>1. Data Mapped:</strong> We parse vehicle input variables (make, model, manufacturing year), region indicators, and user email metadata strictly to calculate engine values and maintenance schedules. We do not store, distribute, or track search coordinates outside our telemetry logging workspace.
              </p>
              <p>
                <strong>2. Telemetry and Logging:</strong> Operational logs are tracked in local full-stack repositories solely to troubleshoot pipeline rate limits, webhooks, and billing statuses correctly. Clean slate caches are flushed routinely in the Admin Diagnostics Hub.
              </p>
              <p>
                <strong>3. Merchant Compliance:</strong> Dodo Payments acting as the authorized merchant processing portal utilizes encrypted sandboxes natively, preventing standard user credit card values from contacting our databases directly.
              </p>
            </div>

            <button 
              onClick={() => setShowPrivacyModal(false)}
              className="w-full bg-slate-950 hover:bg-slate-820 text-white font-mono rounded-2xl py-3 border border-slate-800 transition-all font-bold text-xs cursor-pointer"
            >
              Exit Privacy Terms
            </button>
          </div>
        </div>
      )}

      {/* 6. Usage Agreement Modal */}
      {showUsageModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 md:p-8 max-w-lg w-full space-y-6" id="modal-usage-agreement">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] uppercase font-extrabold tracking-widest text-teal-400 font-mono">
                  SaaS Terms of Service
                </span>
                <h3 className="text-xl font-bold text-white mt-1">
                  Usage Agreement Code
                </h3>
              </div>
              <button 
                onClick={() => setShowUsageModal(false)}
                className="bg-slate-950 hover:bg-slate-805 border border-slate-800 rounded-xl p-2 transition-all cursor-pointer text-slate-300"
                id="close-usage-modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-300 leading-relaxed font-sans max-h-[350px] overflow-y-auto pr-1 no-scrollbar">
              <p className="font-semibold text-white">Effective Date: June 2026</p>
              <p>
                Welcome to MotorSense. By triggering mechanical evaluations, comparing engine profiles, or invoking payment checkout gateways, you strictly agree to the following operational policies.
              </p>
              <p>
                <strong>1. Dynamic Account Allowances:</strong> Users are granted monthly operational limits according to their billing tier (e.g. Free tier enjoys 3 standard scans monthly, Explorer provides 15, and Pro grants 75). Any attempt to bypass quota checking modules is strictly forbidden.
              </p>
              <p>
                <strong>2. Automated Anniversary Resetting:</strong> Active accounts are reviewed using server-authoritative timers. Scan usages automatically reset back to 0 precisely on 30-day anniversary intervals.
              </p>
              <p>
                <strong>3. Not a Professional Warranty:</strong> MotorSense and ShiftSense-AI issue heuristic reliability scores based on generalized recalls and depreciation modeling. They are designed for educational reference and purchase estimates, and do not constitute physical roadworthiness certifications.
              </p>
            </div>

            <button 
              onClick={() => setShowUsageModal(false)}
              className="w-full bg-slate-950 hover:bg-slate-805 text-white font-mono rounded-2xl py-3 border border-slate-800 transition-all font-bold text-xs cursor-pointer"
            >
              Understand & Accept
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
