import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { REQUEST_STATUS } from "@/lib/exportRequests/constants";
import { sanitizeExportRequest } from "@/lib/exportRequests/serializers";
import { createServiceSupabaseClient } from "@/lib/supabase/serverClient";

export const runtime = "nodejs";

const statusValues = REQUEST_STATUS.map((option) => option.value) as [
  (typeof REQUEST_STATUS)[number]["value"],
  ...((typeof REQUEST_STATUS)[number]["value"])[],
];

const updateSchema = z
  .object({
    status: z.enum(statusValues).optional(),
    assigned_to: z.string().optional().or(z.literal("")),
    internal_notes: z.string().max(2000).optional().or(z.literal("")),
  })
  .refine(
    (values) =>
      values.status !== undefined ||
      values.assigned_to !== undefined ||
      values.internal_notes !== undefined,
    {
      message: "Provide at least one field to update",
    },
  );

type RouteContext = {
  params: { id: string };
};

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Invalid update payload", errors: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };

    if (parsed.data.status) {
      updates.status = parsed.data.status;
    }

    if (parsed.data.assigned_to !== undefined) {
      updates.assigned_to = parsed.data.assigned_to?.trim()
        ? parsed.data.assigned_to.trim()
        : null;
    }

    if (parsed.data.internal_notes !== undefined) {
      const notes = parsed.data.internal_notes.trim();
      updates.internal_notes = notes.length ? notes : null;
    }

    const supabase = createServiceSupabaseClient();
    const { data, error } = await supabase
      .from("export_requests")
      .update(updates)
      .eq("id", params.id)
      .select("*")
      .single();

    if (error || !data) {
      const statusCode = error?.code === "PGRST116" ? 404 : 500;
      return NextResponse.json(
        { message: "Unable to update export request", error },
        { status: statusCode },
      );
    }

    return NextResponse.json({ request: sanitizeExportRequest(data) });
  } catch (error) {
    return NextResponse.json(
      { message: "Unexpected error", error: (error as Error).message },
      { status: 500 },
    );
  }
}
