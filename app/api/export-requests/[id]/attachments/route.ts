import { Buffer } from "node:buffer";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { sanitizeExportRequest } from "@/lib/exportRequests/serializers";
import { createServiceSupabaseClient } from "@/lib/supabase/serverClient";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB
const attachmentSchema = z.object({
  token: z.string().min(8, "Missing upload token"),
  kind: z.enum(["reference", "vehicle", "document"] as const),
});

type RouteContext = {
  params: { id: string };
};

export async function POST(request: NextRequest, { params }: RouteContext) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { message: "File is required" },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { message: "File is too large" },
        { status: 400 },
      );
    }

    const parsed = attachmentSchema.safeParse({
      token: formData.get("token"),
      kind: formData.get("kind"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Invalid attachment payload", errors: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const supabase = createServiceSupabaseClient();
    const { data, error } = await supabase
      .from("export_requests")
      .select("upload_token, photos_urls, document_urls")
      .eq("id", params.id)
      .single();

    if (error || !data) {
      return NextResponse.json(
        { message: "Request not found", error },
        { status: 404 },
      );
    }

    if (!data.upload_token || data.upload_token !== parsed.data.token) {
      return NextResponse.json(
        { message: "Invalid upload token" },
        { status: 403 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeFileName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "-");
    const path = `${params.id}/${parsed.data.kind}/${Date.now()}-${safeFileName}`;
    const bucket = process.env.EXPORT_REQUESTS_STORAGE_BUCKET || "export-request-files";

    const uploadResult = await supabase.storage
      .from(bucket)
      .upload(path, buffer, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });

    if (uploadResult.error) {
      return NextResponse.json(
        { message: "Unable to upload file", error: uploadResult.error },
        { status: 500 },
      );
    }

    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(path);

    const publicUrl = urlData.publicUrl;
    const column = parsed.data.kind === "document" ? "document_urls" : "photos_urls";
    const nextUrls = [...((data[column as keyof typeof data] as string[] | null) ?? []), publicUrl];

    const { data: updated, error: updateError } = await supabase
      .from("export_requests")
      .update({
        [column]: nextUrls,
        updated_at: new Date().toISOString(),
      })
      .eq("id", params.id)
      .select("*")
      .single();

    if (updateError || !updated) {
      return NextResponse.json(
        { message: "Unable to save attachment reference", error: updateError },
        { status: 500 },
      );
    }

    return NextResponse.json({
      url: publicUrl,
      request: sanitizeExportRequest(updated),
    });
  } catch (error) {
    return NextResponse.json(
      { message: "Unexpected error", error: (error as Error).message },
      { status: 500 },
    );
  }
}
