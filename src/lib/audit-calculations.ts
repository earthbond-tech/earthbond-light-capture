// Appliance library + load calculations
export const APPLIANCE_LIBRARY: { name: string; type: ApplianceType; defaultLoadW?: number }[] = [
  { name: "Light bulb", type: "Lighting", defaultLoadW: 12 },
  { name: "Tube light", type: "Lighting", defaultLoadW: 36 },
  { name: "Fan", type: "Cooling", defaultLoadW: 75 },
  { name: "Standing fan", type: "Cooling", defaultLoadW: 75 },
  { name: "Ceiling fan", type: "Cooling", defaultLoadW: 80 },
  { name: "Air conditioner", type: "Cooling", defaultLoadW: 1200 },
  { name: "Refrigerator", type: "Refrigeration", defaultLoadW: 200 },
  { name: "Freezer", type: "Refrigeration", defaultLoadW: 250 },
  { name: "Chest freezer", type: "Refrigeration", defaultLoadW: 300 },
  { name: "Cold room", type: "Refrigeration" },
  { name: "Water pump", type: "Motor / Pump", defaultLoadW: 750 },
  { name: "Borehole pump", type: "Motor / Pump", defaultLoadW: 1500 },
  { name: "POS machine", type: "Office Equipment", defaultLoadW: 15 },
  { name: "Laptop", type: "Office Equipment", defaultLoadW: 65 },
  { name: "Desktop computer", type: "Office Equipment", defaultLoadW: 200 },
  { name: "Printer", type: "Office Equipment", defaultLoadW: 300 },
  { name: "TV", type: "Office Equipment", defaultLoadW: 100 },
  { name: "Router", type: "Office Equipment", defaultLoadW: 15 },
  { name: "CCTV", type: "Security / CCTV", defaultLoadW: 50 },
  { name: "Sewing machine", type: "Production Equipment", defaultLoadW: 100 },
  { name: "Welding machine", type: "Industrial Equipment", defaultLoadW: 3500 },
  { name: "Compressor", type: "Industrial Equipment", defaultLoadW: 2200 },
  { name: "Extractor fan", type: "Cooling", defaultLoadW: 100 },
  { name: "Blender", type: "Kitchen Equipment", defaultLoadW: 500 },
  { name: "Microwave", type: "Kitchen Equipment", defaultLoadW: 1000 },
  { name: "Oven", type: "Kitchen Equipment", defaultLoadW: 2000 },
  { name: "Electric cooker", type: "Kitchen Equipment", defaultLoadW: 2500 },
  { name: "Industrial machine", type: "Industrial Equipment" },
];

export type ApplianceType =
  | "Lighting" | "Cooling" | "Refrigeration" | "Motor / Pump"
  | "Office Equipment" | "Security / CCTV" | "Kitchen Equipment"
  | "Production Equipment" | "Industrial Equipment" | "Other";

export const APPLIANCE_TYPES: ApplianceType[] = [
  "Lighting", "Cooling", "Refrigeration", "Motor / Pump",
  "Office Equipment", "Security / CCTV", "Kitchen Equipment",
  "Production Equipment", "Industrial Equipment", "Other",
];

export type LoadUnit = "W" | "kW" | "HP" | "Amps";

export interface LoadCalcInput {
  unit_load: number | null;
  load_unit: LoadUnit | null;
  phase: string | null;
  voltage: number | null;
  quantity: number;
  hours_used_per_day: number | null;
}

export interface LoadCalcResult {
  unit_kw: number | null;
  total_connected_kw: number | null;
  daily_kwh: number | null;
  needs_review: boolean;
  review_reason: string | null;
}

export function calculateLoad(i: LoadCalcInput): LoadCalcResult {
  const { unit_load, load_unit, phase, voltage, quantity, hours_used_per_day } = i;
  if (!unit_load || !load_unit) {
    return { unit_kw: null, total_connected_kw: null, daily_kwh: null, needs_review: true, review_reason: "Missing load value or unit" };
  }
  let unit_kw: number | null = null;
  let needs_review = false;
  let review_reason: string | null = null;

  switch (load_unit) {
    case "W": unit_kw = unit_load / 1000; break;
    case "kW": unit_kw = unit_load; break;
    case "HP": unit_kw = unit_load * 0.746; break;
    case "Amps":
      if (!voltage) {
        needs_review = true;
        review_reason = "Voltage required for Amps calculation";
      } else if (phase === "three") {
        unit_kw = (unit_load * voltage * 1.732) / 1000;
      } else {
        unit_kw = (unit_load * voltage) / 1000;
      }
      break;
  }

  const total_connected_kw = unit_kw != null ? unit_kw * (quantity || 1) : null;
  const daily_kwh = total_connected_kw != null && hours_used_per_day != null
    ? total_connected_kw * hours_used_per_day : null;

  return { unit_kw, total_connected_kw, daily_kwh, needs_review, review_reason };
}

export function generatorKwEstimate(size: number | null, unit: string | null): number | null {
  if (!size) return null;
  if (unit === "kW") return size;
  if (unit === "kVA") return size * 0.8;
  return null;
}
