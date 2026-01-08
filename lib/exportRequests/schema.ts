import { z } from "zod";
import {
  CONTACT_METHODS,
  DESTINATION_OPTIONS,
  LOCATION_TYPES,
  MUST_HAVE_OPTIONS,
  REQUEST_TYPES,
  SOURCE_TIMELINES,
  TITLE_STATUS_OPTIONS,
  TRANSMISSIONS,
  VEHICLE_TYPES,
} from "./constants";

const requestTypeEnum = z.enum(
  REQUEST_TYPES.map((type) => type.value) as [
    (typeof REQUEST_TYPES)[number]["value"],
    ...((typeof REQUEST_TYPES)[number]["value"])[],
  ]
);

const destinationEnum = z.enum(
  DESTINATION_OPTIONS.map((option) => option.value) as [
    (typeof DESTINATION_OPTIONS)[number]["value"],
    ...((typeof DESTINATION_OPTIONS)[number]["value"])[],
  ]
);

const contactEnum = z.enum(
  CONTACT_METHODS.map((option) => option.value) as [
    (typeof CONTACT_METHODS)[number]["value"],
    ...((typeof CONTACT_METHODS)[number]["value"])[],
  ]
);

const mustHaveEnum = z.enum(
  MUST_HAVE_OPTIONS.map((option) => option.value) as [
    (typeof MUST_HAVE_OPTIONS)[number]["value"],
    ...((typeof MUST_HAVE_OPTIONS)[number]["value"])[],
  ]
);

const vehicleTypeEnum = z.enum(
  VEHICLE_TYPES as [
    (typeof VEHICLE_TYPES)[number],
    ...((typeof VEHICLE_TYPES)[number])[],
  ]
);

const transmissionEnum = z.enum(
  TRANSMISSIONS.map((option) => option.value) as [
    (typeof TRANSMISSIONS)[number]["value"],
    ...((typeof TRANSMISSIONS)[number]["value"])[],
  ]
);

const locationTypeEnum = z.enum(
  LOCATION_TYPES.map((option) => option.value) as [
    (typeof LOCATION_TYPES)[number]["value"],
    ...((typeof LOCATION_TYPES)[number]["value"])[],
  ]
);

const titleStatusEnum = z.enum(
  TITLE_STATUS_OPTIONS.map((option) => option.value) as [
    (typeof TITLE_STATUS_OPTIONS)[number]["value"],
    ...((typeof TITLE_STATUS_OPTIONS)[number]["value"])[],
  ]
);

const timelineEnum = z.enum(
  SOURCE_TIMELINES.map((option) => option.value) as [
    (typeof SOURCE_TIMELINES)[number]["value"],
    ...((typeof SOURCE_TIMELINES)[number]["value"])[],
  ]
);

export const baseRequestSchema = z.object({
  request_type: requestTypeEnum,
  full_name: z.string().min(2, "Full name is required"),
  whatsapp: z.string().min(6, "WhatsApp number is required"),
  email: z.string().email().optional().or(z.literal("")),
  honduras_city: z.string().min(2, "City is required"),
  destination_preference: destinationEnum,
  contact_method: contactEnum,
  notes: z.string().max(2000).optional().or(z.literal("")),
  consent: z.literal(true, {
    invalid_type_error: "Consent is required",
  }),
});

const sourceVehicleSchema = baseRequestSchema.extend({
  request_type: z.literal("SOURCE_VEHICLE"),
  vehicle_type: vehicleTypeEnum,
  preferred_makes: z
    .array(z.string().min(1, "Enter a make"))
    .min(1, "Add at least one make"),
  preferred_models: z
    .array(z.string().min(1, "Enter a model"))
    .min(1, "Add at least one model"),
  year_min: z.coerce.number().int().gte(1990),
  year_max: z.coerce.number().int().gte(1990),
  budget_min: z.coerce.number().int().positive(),
  budget_max: z.coerce.number().int().positive(),
  must_haves: z.array(mustHaveEnum).default([]),
  transmission: transmissionEnum,
  color: z.string().max(80).optional().or(z.literal("")),
  nice_to_have: z.string().max(500).optional().or(z.literal("")),
  examples_links: z.array(z.string().url()).optional().default([]),
  timeline: timelineEnum,
}).refine((data) => data.year_max >= data.year_min, {
  message: "Max year must be newer than min year",
  path: ["year_max"],
}).refine((data) => data.budget_max >= data.budget_min, {
  message: "Max budget must be higher than min budget",
  path: ["budget_max"],
});

const shipOwnVehicleSchema = baseRequestSchema.extend({
  request_type: z.literal("SHIP_OWN_VEHICLE"),
  vin: z.string().min(6, "VIN is required"),
  vehicle_year: z.coerce.number().int().gte(1980),
  vehicle_make: z.string().min(2, "Make is required"),
  vehicle_model: z.string().min(1, "Model is required"),
  current_location: z.string().min(3, "City & state required"),
  location_type: locationTypeEnum,
  title_status: titleStatusEnum,
  drivable: z.boolean(),
  pickup_needed: z.boolean(),
});

export const exportRequestInsertSchema = z.discriminatedUnion("request_type", [
  sourceVehicleSchema,
  shipOwnVehicleSchema,
]);

export type ExportRequestInsert = z.infer<typeof exportRequestInsertSchema>;
export type SourceVehicleRequest = z.infer<typeof sourceVehicleSchema>;
export type ShipOwnVehicleRequest = z.infer<typeof shipOwnVehicleSchema>;
