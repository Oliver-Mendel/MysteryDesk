import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { inferArtifactMediaType } from "@/lib/visibility";

export async function GET() {
  const auth = await requireRole(["admin"]);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("artifacts")
      .select("*, hotspots(*), deliveries:artifact_deliveries(*)")
      .eq("session_id", auth.sessionId)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ artifacts: data ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load artifacts.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

const createArtifactSchema = z.object({
  name: z.string().trim().min(1, "File name is required").max(200),
  description: z.string().max(5000).default(""),
  model_url: z.string().url("Please upload a valid file or paste its URL."),
  media_type: z.enum(["model", "image", "document"]).optional(),
  supports_uv_light: z.boolean().default(false),
});

export async function POST(request: Request) {
  const auth = await requireRole(["admin"]);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const json = await request.json();
    const parsed = createArtifactSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid file data." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const detectedType = inferArtifactMediaType(parsed.data.model_url, parsed.data.media_type);
    // Keep DB column within ('model', 'image') constraint; document type is inferred from URL extension
    const dbMediaType = detectedType === "image" ? "image" : "model";
    const { data, error } = await supabase
      .from("artifacts")
      .insert({
        session_id: auth.sessionId,
        name: parsed.data.name,
        description: parsed.data.description,
        model_url: parsed.data.model_url,
        media_type: dbMediaType,
        supports_uv_light: detectedType === "model" ? parsed.data.supports_uv_light : false,
      })
      .select("*, hotspots(*), deliveries:artifact_deliveries(*)")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to create artifact." },
        { status: 500 }
      );
    }

    return NextResponse.json({ artifact: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create artifact.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
