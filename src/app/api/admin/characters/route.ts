import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  const auth = await requireRole(["admin"]);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("characters")
      .select("*")
      .eq("session_id", auth.sessionId)
      .order("name", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ characters: data ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load characters.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

const createCharacterSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160),
  email_address: z.string().trim().min(1, "Email address is required").max(200),
  role_title: z.string().trim().max(160).default(""),
  visible_to: z.enum(["none", "player_a", "player_b", "both"]).default("both"),
});

export async function POST(request: Request) {
  const auth = await requireRole(["admin"]);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const json = await request.json();
    const parsed = createCharacterSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid character data." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("characters")
      .insert({
        session_id: auth.sessionId,
        name: parsed.data.name,
        email_address: parsed.data.email_address,
        role_title: parsed.data.role_title,
        visible_to: parsed.data.visible_to,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to create character." },
        { status: 500 }
      );
    }

    return NextResponse.json({ character: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create character.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
