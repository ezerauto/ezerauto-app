import type { Database } from "@/types/supabase";

export type ExportRequestRow = Database["public"]["Tables"]["export_requests"]["Row"];
export type SanitizedExportRequest = Omit<ExportRequestRow, "upload_token">;

export function sanitizeExportRequest(record: ExportRequestRow): SanitizedExportRequest {
  const { upload_token: _uploadToken, ...rest } = record;
  void _uploadToken;
  return rest;
}
