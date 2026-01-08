export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ExportRequestType = "SOURCE_VEHICLE" | "SHIP_OWN_VEHICLE";
export type ExportRequestStatus =
  | "NEW"
  | "CONTACTED"
  | "QUOTE_SENT"
  | "IN_PROGRESS"
  | "CLOSED";

export type ContactMethod = "WHATSAPP" | "CALL" | "EMAIL";
export type DestinationPreference =
  | "SAN_PEDRO_SULA"
  | "TEGUCIGALPA"
  | "ROATAN"
  | "OTHER";

export interface Database {
  public: {
    Tables: {
      export_requests: {
        Row: {
          id: string;
          request_type: ExportRequestType;
          status: ExportRequestStatus;
          name: string;
          whatsapp: string;
          email: string | null;
          honduras_city: string;
          destination_preference: DestinationPreference;
          contact_method: ContactMethod;
          notes: string | null;
          consent: boolean;
          vehicle_type: string | null;
          preferred_makes: string[] | null;
          preferred_models: string[] | null;
          make_models: Json | null;
          year_min: number | null;
          year_max: number | null;
          budget_min: number | null;
          budget_max: number | null;
          must_haves: string[] | null;
          transmission: string | null;
          color: string | null;
          timeline: string | null;
          nice_to_have: string | null;
          examples_links: string[] | null;
          vin: string | null;
          vehicle_year: number | null;
          vehicle_make: string | null;
          vehicle_model: string | null;
          current_location: string | null;
          location_type: string | null;
          title_status: string | null;
          drivable: boolean | null;
          pickup_needed: boolean | null;
          photos_urls: string[] | null;
          document_urls: string[] | null;
          internal_notes: string | null;
          assigned_to: string | null;
          created_at: string;
          updated_at: string;
          upload_token: string | null;
        };
        Insert: {
          id?: string;
          request_type: ExportRequestType;
          status?: ExportRequestStatus;
          name: string;
          whatsapp: string;
          email?: string | null;
          honduras_city: string;
          destination_preference: DestinationPreference;
          contact_method: ContactMethod;
          notes?: string | null;
          consent: boolean;
          vehicle_type?: string | null;
          preferred_makes?: string[] | null;
          preferred_models?: string[] | null;
          make_models?: Json | null;
          year_min?: number | null;
          year_max?: number | null;
          budget_min?: number | null;
          budget_max?: number | null;
          must_haves?: string[] | null;
          transmission?: string | null;
          color?: string | null;
          timeline?: string | null;
          nice_to_have?: string | null;
          examples_links?: string[] | null;
          vin?: string | null;
          vehicle_year?: number | null;
          vehicle_make?: string | null;
          vehicle_model?: string | null;
          current_location?: string | null;
          location_type?: string | null;
          title_status?: string | null;
          drivable?: boolean | null;
          pickup_needed?: boolean | null;
          photos_urls?: string[] | null;
          document_urls?: string[] | null;
          internal_notes?: string | null;
          assigned_to?: string | null;
          created_at?: string;
          updated_at?: string;
          upload_token?: string | null;
        };
        Update: {
          id?: string;
          request_type?: ExportRequestType;
          status?: ExportRequestStatus;
          name?: string;
          whatsapp?: string;
          email?: string | null;
          honduras_city?: string;
          destination_preference?: DestinationPreference;
          contact_method?: ContactMethod;
          notes?: string | null;
          consent?: boolean;
          vehicle_type?: string | null;
          preferred_makes?: string[] | null;
          preferred_models?: string[] | null;
          make_models?: Json | null;
          year_min?: number | null;
          year_max?: number | null;
          budget_min?: number | null;
          budget_max?: number | null;
          must_haves?: string[] | null;
          transmission?: string | null;
          color?: string | null;
          timeline?: string | null;
          nice_to_have?: string | null;
          examples_links?: string[] | null;
          vin?: string | null;
          vehicle_year?: number | null;
          vehicle_make?: string | null;
          vehicle_model?: string | null;
          current_location?: string | null;
          location_type?: string | null;
          title_status?: string | null;
          drivable?: boolean | null;
          pickup_needed?: boolean | null;
          photos_urls?: string[] | null;
          document_urls?: string[] | null;
          internal_notes?: string | null;
          assigned_to?: string | null;
          created_at?: string;
          updated_at?: string;
          upload_token?: string | null;
        };
        Relationships: never[];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
