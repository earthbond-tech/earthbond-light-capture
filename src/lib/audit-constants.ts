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

export const ADDITIONAL_POWER_EQUIPMENT = [
  { key: "UPS", label: "UPS", photoCategory: "ups" },
  { key: "Changeover", label: "Changeover switch", photoCategory: "changeover" },
  { key: "ATS", label: "ATS (Automatic Transfer Switch)", photoCategory: "ats" },
  { key: "Autostart", label: "Autostart", photoCategory: "autostart" },
  { key: "Other", label: "Other", photoCategory: "other_equipment" },
] as const;

export type MediaCategory = {
  key: string;
  label: string;
  required?: boolean;
  requiredIfGenerator?: boolean;
  requiredIfArea?: string; // matches an INSTALLATION_AREAS value
  requiredIfEquipment?: string; // matches an ADDITIONAL_POWER_EQUIPMENT key
};

export const REQUIRED_MEDIA_CATEGORIES: MediaCategory[] = [
  { key: "front_of_business", label: "Front of business", required: true },
  { key: "roof", label: "Roof", requiredIfArea: "Roof" },
  { key: "db_board", label: "Picture of Distribution Box / Electrical Panel(s)", required: true },
  { key: "inverter_location", label: "Proposed inverter/battery location", required: true },
  { key: "generator", label: "Generator", requiredIfGenerator: true },
  { key: "generator_nameplate", label: "Generator nameplate", requiredIfGenerator: true },
  { key: "meter_area", label: "Meter area" },
  { key: "appliance", label: "Appliance photo" },
  { key: "appliance_nameplate", label: "Appliance nameplate" },
  { key: "shading", label: "Shading area" },
  { key: "car_park", label: "Car park / canopy area", requiredIfArea: "Car park / canopy" },
  { key: "ground_mount", label: "Ground mount area", requiredIfArea: "Ground mount" },
  { key: "ups", label: "UPS", requiredIfEquipment: "UPS" },
  { key: "changeover", label: "Changeover switch", requiredIfEquipment: "Changeover" },
  { key: "ats", label: "ATS", requiredIfEquipment: "ATS" },
  { key: "autostart", label: "Autostart", requiredIfEquipment: "Autostart" },
  { key: "other_equipment", label: "Other power equipment", requiredIfEquipment: "Other" },
  { key: "cable_route", label: "Proposed Cable Route/ Path" },
  { key: "other", label: "Other site evidence" },
];

export const STEPS = [
  { key: "client", title: "Client & Site Contact", num: 1 },
  { key: "location", title: "Location & GPS", num: 2 },
  { key: "generator", title: "Generator Information", num: 3 },
  { key: "grid", title: "Grid/ PHCN / NEPA Information", num: 4 },
  { key: "roof", title: "Roof & Installation Area", num: 5 },
  { key: "appliances", title: "Appliance / Load Capture", num: 6 },
  { key: "photos", title: "Photos & Videos", num: 7 },
  { key: "review", title: "Review & Submit", num: 8 },
] as const;
export const TOTAL_STEPS = STEPS.length;
