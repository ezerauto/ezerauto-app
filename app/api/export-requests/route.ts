import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { REQUEST_STATUS, REQUEST_TYPES } from "@/lib/exportRequests/constants";
import { mapToInsertPayload } from "@/lib/exportRequests/mappers";
import { exportRequestInsertSchema } from "@/lib/exportRequests/schema";
import { sanitizeExportRequest } from "@/lib/exportRequests/serializers";
import { createServiceSupabaseClient } from "@/lib/supabase/serverClient";

export const runtime = "nodejs";

const requestTypeValues = REQUEST_TYPES.map((option) => option.value) as [
  (typeof REQUEST_TYPES)[number]["value"],
  ...((typeof REQUEST_TYPES)[number]["value"])[],
];

const statusValues = REQUEST_STATUS.map((option) => option.value) as [
  (typeof REQUEST_STATUS)[number]["value"],
  ...((typeof REQUEST_STATUS)[number]["value"])[],
];

const listQuerySchema = z.object({
  status: z.enum(statusValues).optional(),
  request_type: z.enum(requestTypeValues).optional(),
  assigned_to: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = exportRequestInsertSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Invalid request",
          errors: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const uploadToken = crypto.randomUUID();
    const supabase = createServiceSupabaseClient();
    const insertPayload = mapToInsertPayload(parsed.data, {
      uploadToken,
    });

    const { data, error } = await supabase
      .from("export_requests")
      .insert(insertPayload)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { message: "Unable to create export request", error },
        { status: 500 },
      );
    }

    const message = parsed.data.request_type === "SOURCE_VEHICLE"
      ? "Thanks — we received your request. We’ll message you on WhatsApp within 1 business day with next steps."
      : "Got it — we’ll review your vehicle and location, then contact you on WhatsApp to confirm documents, pickup, and estimated shipping cost.";

    return NextResponse.json(
      {
        request: sanitizeExportRequest(data),
        upload_token: uploadToken,
        message,
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      { message: "Unexpected error", error: (error as Error).message },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  const supabase = createServiceSupabaseClient();
  const url = new URL(request.url);
  const parsed = listQuerySchema.safeParse({
    status: url.searchParams.get("status") ?? undefined,
    request_type: url.searchParams.get("request_type") ?? undefined,
    assigned_to: url.searchParams.get("assigned_to") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid filters", errors: parsed.error.flatten() },
      { status: 400 },
    );
  }

  let query = supabase
    .from("export_requests")
    .select("*")
    .order("created_at", { ascending: false });

  const { request_type, status, assigned_to, limit } = parsed.data;

  if (request_type) {
    query = query.eq("request_type", request_type);
  }

  if (status) {
    query = query.eq("status", status);
  }

  if (assigned_to === "unassigned") {
    query = query.is("assigned_to", null);
  } else if (assigned_to) {
    query = query.eq("assigned_to", assigned_to);
  }

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;

  if (error || !data) {
    return NextResponse.json(
      { message: "Failed to load export requests", error },
      { status: 500 },
    );
  }

  return NextResponse.json({ data: data.map(sanitizeExportRequest) });
}
