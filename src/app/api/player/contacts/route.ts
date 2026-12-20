import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { getInvestigatorEmailAddress } from "@/lib/visibility";
import type { ContactOption, PlayerRole } from "@/lib/types";

export async function GET() {
  const auth = await requireRole(["player_a", "player_b"]);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const myRole = auth.role as PlayerRole;
    const partnerRole: PlayerRole = myRole === "player_a" ? "player_b" : "player_a";

    const [{ data: session }, { data: chars }] = await Promise.all([
      supabase
        .from("sessions")
        .select("player_a_name, player_b_name")
        .eq("id", auth.sessionId)
        .maybeSingle(),
      supabase
        .from("characters")
        .select("*")
        .eq("session_id", auth.sessionId)
        .in("visible_to", ["both", myRole])
        .order("name", { ascending: true }),
    ]);

    const rawPartnerName =
      partnerRole === "player_a" ? session?.player_a_name : session?.player_b_name;
    const partnerName =
      rawPartnerName === "Player A"
        ? "Investigator A"
        : rawPartnerName === "Player B"
        ? "Investigator B"
        : rawPartnerName || (partnerRole === "player_a" ? "Investigator A" : "Investigator B");

    const contacts: ContactOption[] = [
      {
        id: `partner-${partnerRole}`,
        name: partnerName,
        email_address: getInvestigatorEmailAddress(partnerRole),
        subtitle: "Assigned Partner",
        kind: "partner",
      },
    ];

    for (const c of chars ?? []) {
      contacts.push({
        id: c.id,
        name: c.name,
        email_address: c.email_address,
        subtitle: c.role_title || "Directory Contact",
        kind: "character",
      });
    }

    return NextResponse.json({ contacts });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load contacts.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
