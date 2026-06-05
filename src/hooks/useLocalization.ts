import { useState, useEffect } from "react";
import { LocalTerminology } from "../types";

export interface LocalizationRegion {
  countryCode: string;
  countryName: string;
  isMetric: boolean;
  terminology: LocalTerminology;
}

const TERMINOLOGY_MAPS: Record<string, LocalTerminology> = {
  "South Africa": {
    bakkie: "Bakkie",
    bonnet: "Bonnet",
    boot: "Boot",
    cubbyhole: "Cubbyhole",
    robot: "Robot",
    indicator: "Indicator",
    biscuits: "Biscuit Spare",
    marketLabel: "ZA Market Curve",
    conventions: "SABS emissions & SARS dynamic compliance parameters applied."
  },
  "Australia": {
    bakkie: "Utility Vehicle (Ute)",
    bonnet: "Bonnet",
    boot: "Boot",
    cubbyhole: "Glove Box",
    robot: "Traffic Lights",
    indicator: "Indicator",
    biscuits: "Space-saver Spare",
    marketLabel: "RHD Standard Curve",
    conventions: "Euro-6 Emission Protocols & Right-Hand-Drive engineering audited."
  },
  "United Kingdom": {
    bakkie: "Utility Vehicle (Ute)",
    bonnet: "Bonnet",
    boot: "Boot",
    cubbyhole: "Glove Box",
    robot: "Traffic Lights",
    indicator: "Indicator",
    biscuits: "Space-saver Spare",
    marketLabel: "RHD Standard Curve",
    conventions: "Euro-6 Emission Protocols & Right-Hand-Drive engineering audited."
  },
  "Europe": {
    bakkie: "Utility Vehicle (Ute)",
    bonnet: "Bonnet",
    boot: "Boot",
    cubbyhole: "Glove Box",
    robot: "Traffic Lights",
    indicator: "Indicator",
    biscuits: "Space-saver Spare",
    marketLabel: "RHD Standard Curve",
    conventions: "Euro-6 Emission Protocols & Right-Hand-Drive engineering audited."
  },
  "United States": {
    bakkie: "Pickup Truck",
    bonnet: "Hood",
    boot: "Trunk",
    cubbyhole: "Glove Compartment",
    robot: "Traffic Signal",
    indicator: "Turn Signal",
    biscuits: "Compact Spare",
    marketLabel: "Global Resale Benchmark",
    conventions: "EPA compliance parameters & LHD Roadworthiness checked."
  },
  "International (USD)": {
    bakkie: "Utility Vehicle",
    bonnet: "Hood",
    boot: "Trunk",
    cubbyhole: "Glove Compartment",
    robot: "Traffic Signal",
    indicator: "Turn Signal",
    biscuits: "Compact Spare",
    marketLabel: "International Resale Index",
    conventions: "Global SI metrics & UNECE standards applied."
  }
};

const DEFAULT_REGION: LocalizationRegion = {
  countryCode: "INT",
  countryName: "International (USD)",
  isMetric: true,
  terminology: TERMINOLOGY_MAPS["International (USD)"]
};

export function useLocalization() {
  const [regionState, setRegionState] = useState<LocalizationRegion>(DEFAULT_REGION);
  const [isLoading, setIsLoading] = useState(true);

  const getRegionByName = (name: string): LocalizationRegion => {
    const term = TERMINOLOGY_MAPS[name] || TERMINOLOGY_MAPS["International (USD)"];
    const codeMap: Record<string, string> = {
      "United States": "US",
      "South Africa": "ZA",
      "United Kingdom": "GB",
      "Europe": "EU",
      "Australia": "AU",
      "International (USD)": "INT"
    };
    return {
      countryCode: codeMap[name] || "INT",
      countryName: name,
      isMetric: name !== "United States", // Only US is Imperial/false by default for units, others are Metric/true
      terminology: term
    };
  };

  const setRegionAndLocalize = (name: string) => {
    const verifiedRegion = getRegionByName(name);
    setRegionState(verifiedRegion);
  };

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 2500); // Fast timeout for responsiveness

    async function fetchGeo() {
      try {
        const res = await fetch("https://ipapi.co/json/", { signal: controller.signal });
        if (!res.ok) throw new Error("Geo fetch failed");
        const data = await res.json();
        clearTimeout(timeoutId);
        if (!active) return;

        const countryCode = data.country_code;
        let name = "International (USD)";
        if (countryCode === "US") name = "United States";
        else if (countryCode === "ZA") name = "South Africa";
        else if (countryCode === "GB") name = "United Kingdom";
        else if (countryCode === "AU") name = "Australia";
        else if (["DE", "FR", "IT", "ES", "NL", "BE", "AT", "CH", "SE", "NO", "FI", "DK", "PL", "IE", "PT", "GR"].includes(countryCode)) {
          name = "Europe";
        }

        const geoRegion = getRegionByName(name);
        geoRegion.countryCode = countryCode || geoRegion.countryCode;
        setRegionState(geoRegion);
        setIsLoading(false);
      } catch (err) {
        if (active) {
          // Graceful fallback to International (USD) with standard metric profile
          setRegionState(DEFAULT_REGION);
          setIsLoading(false);
        }
      }
    }

    fetchGeo();

    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeoutId);
    };
  }, []);

  return {
    region: regionState,
    setRegionAndLocalize,
    isLoading
  };
}
