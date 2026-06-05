/**
 * Dynamic Unit Transformation Utilities for Last-Mile Presentation
 * 
 * DESIGN PROTOCOL:
 * 1. Database-Level Standardization: All mechanical records stored globally (e.g. in Firestore and PostgreSQL)
 *    must represent distance in absolute kilometers [km] and power in absolute kilowatts [kW] as raw numbers.
 * 2. Last-Mile Dynamic Transformation: Client-side functions intercept standard metric integers/floats 
 *    just-in-time to translate and format values based on localized region settings and user preferences.
 */

// Conversion Multipliers
export const KM_TO_MILES = 0.621371192;
export const KW_TO_HP = 1.34102209;
export const KMH_TO_MPH = 0.621371192;

/**
 * Interface representing raw unformatted metrics directly extracted from the cloud datastore
 */
export interface RawVehicleMetrics {
  odometerReadingKm: number;
  enginePowerKw: number;
  maxSpeedKmh: number;
  recommendedServiceIntervalKm: number;
}

/**
 * Interface representing localized telemetry outputs suitable for immediate injection into UI nodes or file buffers
 */
export interface FormattedVehicleOutput {
  powerOutput: string;
  odometerReading: string;
  maxSpeed: string;
  serviceInterval: string;
  unitPower: "kW" | "hp";
  unitDistance: "km" | "miles";
  unitSpeed: "km/h" | "mph";
}

/**
 * Formats engine power on-the-fly dynamically.
 * @param kwValue Engine power in kilowatts (raw metric baseline)
 * @param isMetric True for Metric (kW), false for Imperial (hp)
 */
export function formatPowerVal(kwValue: number, isMetric: boolean): string {
  if (isMetric) {
    return `${Math.round(kwValue)} kW`;
  } else {
    const hp = Math.round(kwValue * KW_TO_HP);
    return `${hp} hp`;
  }
}

/**
 * Formats distance/odometer fields on-the-fly dynamically.
 * @param kmValue Distance in kilometers (raw metric baseline)
 * @param isMetric True for Metric (km), false for Imperial (miles)
 * @param decimals Decimal precision override
 */
export function formatDistanceVal(kmValue: number, isMetric: boolean, decimals = 0): string {
  const value = isMetric ? kmValue : kmValue * KM_TO_MILES;
  const unit = isMetric ? "km" : "miles";
  return `${Math.round(value).toLocaleString()} ${unit}`;
}

/**
 * Formats velocity / speed thresholds on-the-fly dynamically.
 * @param kmhValue Velocity in km/h (raw metric baseline)
 * @param isMetric True for Metric (km/h), false for Imperial (mph)
 */
export function formatSpeedVal(kmhValue: number, isMetric: boolean): string {
  if (isMetric) {
    return `${Math.round(kmhValue)} km/h`;
  } else {
    const mph = Math.round(kmhValue * KMH_TO_MPH);
    return `${mph} mph`;
  }
}

/**
 * Formats currency values into highly readable localized standards, supporting adaptive symbols
 * @param amount Base numerical currency amount
 * @param region Selected geopolitical locale
 * @param currency Symbol/ISO indicator (e.g. "R", "$", "€")
 */
export function formatLocalizedCurrency(amount: number, region: string, currency: string): string {
  let locale = "en-US";
  switch (region) {
    case "South Africa":
      locale = "en-ZA";
      break;
    case "Europe":
      locale = "de-DE";
      break;
    case "United Kingdom":
      locale = "en-GB";
      break;
    case "Australia":
      locale = "en-AU";
      break;
    default:
      locale = "en-US";
  }
  
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency === "R" ? "ZAR" : currency === "€" ? "EUR" : currency === "£" ? "GBP" : currency === "A$" ? "AUD" : "USD",
    maximumFractionDigits: 0
  }).format(amount);
}

/**
 * Transforms an entire raw evaluation record buffer on-the-fly for clean JSON data exports or report prints.
 * This ensures exported payloads contain both raw database baselines and converted display values.
 * 
 * @param rawScan Typical raw telemetry object containing pure numeric baseline values
 * @param isMetric Preferred unit state
 * @returns Combined layout payload for downstream report downloaders
 */
export function transformScanDataForExport(
  rawScan: any, 
  isMetric: boolean
): any {
  // Extract or generate raw specs
  const rawPowerKw = rawScan.vehicleSpecs?.powerKw || 150;
  const rawOdometerKm = rawScan.vehicleSpecs?.mileageKm || 120000;
  const rawTopSpeedKmh = rawScan.vehicleSpecs?.topSpeedKmh || 220;
  const rawServiceIntervalKm = rawScan.vehicleSpecs?.serviceIntervalKm || 15000;

  return {
    ...rawScan,
    meta: {
      exportedAt: new Date().toISOString(),
      exportUnitSystem: isMetric ? "Metric (Standard)" : "Imperial (Localized)",
      enforcedDatabaseStandard: "SI Metrics (Kilometers, Kilowatts)"
    },
    // Dynamically added transformation layer (Last-Mile Injection for reports)
    renderedSpecs: {
      power: formatPowerVal(rawPowerKw, isMetric),
      odometer: formatDistanceVal(rawOdometerKm, isMetric),
      topSpeed: formatSpeedVal(rawTopSpeedKmh, isMetric),
      recommendedService: formatDistanceVal(rawServiceIntervalKm, isMetric),
      rawPowerKw,
      rawOdometerKm,
      rawTopSpeedKmh,
      rawServiceIntervalKm,
    },
    // Dynamic price formatting
    renderedValue: {
      averagePriceFormatted: formatLocalizedCurrency(
        rawScan.marketValue?.averagePrice || 0, 
        rawScan.vehicle?.region || "United States", 
        rawScan.marketValue?.currency || "$"
      ),
      suggestedRetailRange: rawScan.marketValue?.suggestedRetailRange || ""
    }
  };
}
