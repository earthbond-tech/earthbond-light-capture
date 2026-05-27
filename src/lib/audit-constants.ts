export const NIGERIAN_STATES = [
  "Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno",
  "Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","FCT - Abuja","Gombe",
  "Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos",
  "Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto",
  "Taraba","Yobe","Zamfara",
];

export const SITE_CONTACT_ROLES = ["Owner","Manager","Facilities Manager","Operations Manager","Staff","Security","Other","Not sure"];

export const BUSINESS_TYPES = [
  "Retail","Restaurant / Food Service","Office","School","Hospital / Clinic",
  "Hotel / Hospitality","Manufacturing","Cold Storage","Agriculture",
  "Religious Institution","Residential Estate","Other",
];

export const GENERATOR_TYPES = ["Diesel","Petrol","Gas","Hybrid","Not sure"];
export const GENERATOR_SIZE_UNITS = ["kVA","kW","Not sure"];
export const FUEL_PERIODS = ["Per day","Per week","Per month","Not sure"];
export const GENERATOR_CONDITIONS = ["New","Good","Fair","Poor","Not sure"];
export const GENERATOR_LOCATIONS = ["Uncovered Outdoor","Covered / Generator House"];

export const GRID_RELIABILITY = ["Reliable","Somewhat reliable","Unreliable","Rarely available","Not sure"];
export const METER_TYPES = ["Prepaid","Postpaid","No meter","Not sure"];

export const INSTALLATION_AREAS = ["Roof","Ground mount","Car park / canopy","Not sure","Other"];
export const ROOF_MATERIALS = ["Aluminum / metal","Concrete","Tile","Long-span roofing sheet","Stone-coated","Other","Not sure"];
export const ROOF_CONDITIONS = ["Good","Fair","Poor","Unsafe / do not climb","Not sure"];
export const ROOF_ACCESS = ["Yes","No","Not safe","Not sure"];
export const ROOF_DIRECTIONS = ["North","North-East","East","South-East","South","South-West","West","North-West","Not sure"];
export const SHADING_OPTIONS = ["Nearby buildings","Trees","Water tank","Telecom mast","Parapet wall","Other roof structures","None observed","Not sure"];

export const GPS_MISSING_REASONS = ["Phone GPS issue","Poor network","Client declined","Electrician forgot","Other"];

export type MediaCategory = {
  key: string;
  label: string;
  required?: boolean;
  requiredIfGenerator?: boolean;
  requiredIfArea?: string; // matches an INSTALLATION_AREAS value
};

export const REQUIRED_MEDIA_CATEGORIES: MediaCategory[] = [
  { key: "front_of_business", label: "Front of business", required: true },
  { key: "roof", label: "Roof", requiredIfArea: "Roof" },
  { key: "db_board", label: "DB board / electrical panel", required: true },
  { key: "inverter_location", label: "Proposed inverter/battery location", required: true },
  { key: "generator", label: "Generator", requiredIfGenerator: true },
  { key: "generator_nameplate", label: "Generator nameplate" },
  { key: "meter_area", label: "Meter area" },
  { key: "appliance", label: "Appliance / nameplate" },
  { key: "shading", label: "Shading area" },
  { key: "car_park", label: "Car park / canopy area", requiredIfArea: "Car park / canopy" },
  { key: "ground_mount", label: "Ground mount area", requiredIfArea: "Ground mount" },
  { key: "cable_route", label: "Cable route / distance path" },
  { key: "other", label: "Other site evidence" },
];

export const STEPS = [
  { key: "client", title: "Client & Site Contact", num: 1 },
  { key: "location", title: "Location & GPS", num: 2 },
  { key: "generator", title: "Generator Information", num: 3 },
  { key: "grid", title: "Grid / NEPA Information", num: 4 },
  { key: "roof", title: "Roof & Installation Area", num: 5 },
  { key: "appliances", title: "Appliance / Load Capture", num: 6 },
  { key: "photos", title: "Photos & Videos", num: 7 },
  { key: "review", title: "Review & Submit", num: 8 },
] as const;
export const TOTAL_STEPS = STEPS.length;
