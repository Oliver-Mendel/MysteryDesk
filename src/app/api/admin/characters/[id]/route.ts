import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";

const patchSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  email_address: z.string().trim().min(1).max(200).optional(),
  role_title: z.string().trim().max(160).optional(),
  visible_to: z.enum(["none", "player_a", "player_b", "both"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin"]);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const json = await request.json();
    const parsed = patchSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid character update." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const updates: Record<string, string> = {};
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.email_address !== undefined) updates.email_address = parsed.data.email_address;
    if (parsed.data.role_title !== undefined) updates.role_title = parsed.data.role_title;
    if (parsed.data.visible_to !== undefined) updates.visible_to = parsed.data.visible_to;

    const { error } = await supabase
      .from("characters")
      .update(updates)
      .eq("id", id)
      .eq("session_id", auth.sessionId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update character.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin"]);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("characters")
      .delete()
      .eq("id", id)
      .eq("session_id", auth.sessionId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete character.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
