import type { Database } from "@/types/supabase";
import type { ExportRequestInsert } from "./schema";
import { buildMakeModelPairs, cleanNullableString, cleanStringArray } from "./utils";

export function mapToInsertPayload(
  payload: ExportRequestInsert,
  options?: { uploadToken?: string },
): Database["public"]["Tables"]["export_requests"]["Insert"] {
  const timestamp = new Date().toISOString();
  const base = {
    name: payload.full_name.trim(),
    whatsapp: payload.whatsapp.trim(),
    email: cleanNullableString(payload.email),
    honduras_city: payload.honduras_city.trim(),
    destination_preference: payload.destination_preference,
    contact_method: payload.contact_method,
    notes: cleanNullableString(payload.notes),
    consent: payload.consent,
    status: "NEW" as const,
    assigned_to: null,
    internal_notes: null,
    photos_urls: [],
    document_urls: [],
    created_at: timestamp,
    updated_at: timestamp,
    upload_token: options?.uploadToken ?? null,
  } satisfies Partial<Database["public"]["Tables"]["export_requests"]["Insert"]>;

  if (payload.request_type === "SOURCE_VEHICLE") {
    const preferredMakes = cleanStringArray(payload.preferred_makes) ?? [];
    const preferredModels = cleanStringArray(payload.preferred_models) ?? [];
    const makeModelPairs = buildMakeModelPairs(preferredMakes, preferredModels);

    return {
      ...base,
      request_type: payload.request_type,
      vehicle_type: payload.vehicle_type,
      preferred_makes: preferredMakes,
      preferred_models: preferredModels,
      make_models: makeModelPairs,
      year_min: payload.year_min,
      year_max: payload.year_max,
      budget_min: payload.budget_min,
      budget_max: payload.budget_max,
      must_haves: payload.must_haves ?? [],
      transmission: payload.transmission,
      color: cleanNullableString(payload.color),
      nice_to_have: cleanNullableString(payload.nice_to_have),
      examples_links: payload.examples_links ?? [],
      timeline: payload.timeline,
    } as Database["public"]["Tables"]["export_requests"]["Insert"];
  }

  return {
    ...base,
    request_type: payload.request_type,
    vin: payload.vin.trim().toUpperCase(),
    vehicle_year: payload.vehicle_year,
    vehicle_make: payload.vehicle_make.trim(),
    vehicle_model: payload.vehicle_model.trim(),
    current_location: payload.current_location.trim(),
    location_type: payload.location_type,
    title_status: payload.title_status,
    drivable: payload.drivable,
    pickup_needed: payload.pickup_needed,
  } as Database["public"]["Tables"]["export_requests"]["Insert"];
}
