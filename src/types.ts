export interface VehicleInput {
  make: string;
  model: string;
  year: number;
}

export interface KnownFlaw {
  title: string;
  component: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  description: string;
  symptoms: string;
  repairCostEstimate: number;
}

export interface MarketCurvePoint {
  year: number;
  value: number;
}

export interface VehicleEvaluation {
  vehicle: {
    make: string;
    model: string;
    year: number;
    region: string;
  };
  evaluatedAt: string;
  marketValue: {
    averagePrice: number;
    currency: string;
    suggestedRetailRange: string;
    privateSaleValue: number;
    tradeInValue: number;
    historicalDepreciation: MarketCurvePoint[];
  };
  mechanicalAudit: {
    knownFlaws: KnownFlaw[];
    maintenanceScore: number;
    averageAnnualCost: number;
    riskAssessment: string;
  };
  lemonScan: {
    isLemonCandidate: boolean;
    regulatoryAudit: string;
    warningIndicators: string[];
    salvageCheck: string;
  };
  isHeuristicFallback?: boolean;
  fallbackReason?: string;
}

export interface ComparedVehicle {
  id: string;
  name: string;
  maintenanceScore: number;
  averageAnnualCost: number;
  depreciationGrade: string;
  lemonRisk: string;
  safetyRating: string;
  verdict: string;
}

export interface MultiComparisonResult {
  comparedVehicles: ComparedVehicle[];
  comparisonCriteria: string[];
  localFuelOrEmissionStandards: string;
  globalRecommendation: string;
  isHeuristicFallback?: boolean;
  fallbackReason?: string;
}

export interface TelemetryLog {
  id: string;
  timestamp: string;
  event: string;
  module: string;
  intensity: "info" | "warning" | "success" | "error";
  description: string;
}

export interface PaymentLog {
  id: string;
  timestamp: string;
  email: string;
  amount: number;
  currency: string;
  country: string;
  tax: number;
  plan: string;
  status: string;
  gateway: string;
  docId: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  target: string;
  details: string;
}

export interface LocalTerminology {
  bakkie: string;
  bonnet: string;
  boot: string;
  cubbyhole: string;
  robot: string;
  indicator: string;
  biscuits: string;
  marketLabel: string;
  conventions: string;
}
