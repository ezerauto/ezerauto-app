export const REQUEST_TYPES = [
  {
    label: "Find a Vehicle For Me",
    value: "SOURCE_VEHICLE" as const,
    description:
      "Tell us what you want and your budget. We source options, confirm condition, and export it.",
  },
  {
    label: "Ship My Vehicle",
    value: "SHIP_OWN_VEHICLE" as const,
    description:
      "Already have a vehicle? We handle export prep, paperwork, transport, and delivery coordination.",
  },
];

export const REQUEST_STATUS = [
  { label: "New", value: "NEW" as const },
  { label: "Contacted", value: "CONTACTED" as const },
  { label: "Quote Sent", value: "QUOTE_SENT" as const },
  { label: "In Progress", value: "IN_PROGRESS" as const },
  { label: "Closed", value: "CLOSED" as const },
];

export const DESTINATION_OPTIONS = [
  { label: "San Pedro Sula", value: "SAN_PEDRO_SULA" as const },
  { label: "Tegucigalpa", value: "TEGUCIGALPA" as const },
  { label: "Roatán", value: "ROATAN" as const },
  { label: "Other", value: "OTHER" as const },
];

export const CONTACT_METHODS = [
  { label: "WhatsApp", value: "WHATSAPP" as const },
  { label: "Call", value: "CALL" as const },
  { label: "Email", value: "EMAIL" as const },
];

export const VEHICLE_TYPES = [
  "SUV",
  "Sedan",
  "Pickup",
  "Jeep",
  "Van",
  "Other",
] as const;

export const MUST_HAVE_OPTIONS = [
  { label: "4x4 / AWD", value: "FOUR_BY_FOUR" as const },
  { label: "3rd row", value: "THIRD_ROW" as const },
  { label: "Leather", value: "LEATHER" as const },
  { label: "Fuel economy priority", value: "FUEL_ECONOMY" as const },
  { label: "Low miles", value: "LOW_MILES" as const },
  { label: "Clean title only", value: "CLEAN_TITLE" as const },
];

export const TRANSMISSIONS = [
  { label: "Automatic", value: "AUTO" },
  { label: "Manual", value: "MANUAL" },
  { label: "Either", value: "EITHER" },
];

export const SOURCE_TIMELINES = [
  { label: "ASAP", value: "ASAP" },
  { label: "2–4 weeks", value: "2_4_WEEKS" },
  { label: "1–2 months", value: "1_2_MONTHS" },
];

export const LOCATION_TYPES = [
  { label: "Home", value: "HOME" },
  { label: "Shop", value: "SHOP" },
  { label: "Storage", value: "STORAGE" },
  { label: "Dealer", value: "DEALER" },
  { label: "Port", value: "PORT" },
];

export const TITLE_STATUS_OPTIONS = [
  { label: "Title in hand", value: "TITLE_IN_HAND" },
  { label: "Financed", value: "FINANCED" },
  { label: "Unsure", value: "UNSURE" },
];

export const TIMELINE_STEPS = {
  SOURCE_VEHICLE: [
    "Request submitted",
    "We confirm specs + budget",
    "We send options + pricing",
    "You approve + pay deposit",
    "We purchase, prep, and ship",
  ],
  SHIP_OWN_VEHICLE: [
    "Request submitted",
    "We confirm ownership + location",
    "Export prep & documents",
    "Transport to port / shipper",
    "Delivery coordination in Honduras",
  ],
} as const;

export const FAQ_ITEMS = [
  {
    question: "How long does it take?",
    answer:
      "Sourcing usually takes 1–3 weeks once specs are confirmed. Shipping-only moves as soon as paperwork and transport are scheduled.",
  },
  {
    question: "What documents do I need?",
    answer:
      "For sourcing we just need your ID and delivery details. Shipping-only requires proof of ownership, title (or finance release), and a copy of your ID.",
  },
  {
    question: "Can you ship from anywhere in the U.S.?",
    answer:
      "Yes. We coordinate transport from homes, dealers, storage, or ports anywhere in the continental U.S.",
  },
  {
    question: "Can you deliver to Roatán?",
    answer:
      "Absolutely. We run regular sailings to Roatán plus San Pedro Sula and Tegucigalpa. Remote destinations are quoted case-by-case.",
  },
  {
    question: "Do you help with customs in Honduras?",
    answer:
      "We coordinate with trusted brokers and provide the paperwork your customs agent needs. We guide you, but taxes/clearance are paid locally.",
  },
  {
    question: "What if I want a specific model?",
    answer:
      "That's our specialty. Share must-haves, trim, and budget, and we'll hunt the right vehicle with inspection photos before you commit.",
  },
];

export type RequestTypeValue = (typeof REQUEST_TYPES)[number]["value"];
export type RequestStatusValue = (typeof REQUEST_STATUS)[number]["value"];
export type DestinationValue = (typeof DESTINATION_OPTIONS)[number]["value"];
export type ContactMethodValue = (typeof CONTACT_METHODS)[number]["value"];
export type MustHaveValue = (typeof MUST_HAVE_OPTIONS)[number]["value"];
export type VehicleTypeValue = (typeof VEHICLE_TYPES)[number];
