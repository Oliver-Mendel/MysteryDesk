import { describe, expect, it } from "vitest";
import {
  filterDeliveriesForPlayer,
  filterEmailsForPlayer,
  getInvestigatorEmailAddress,
  inferArtifactMediaType,
  isTargetVisibleToPlayer,
} from "../visibility";
import type { ArtifactDeliveryRecord, EmailRecord } from "../types";

function makeEmail(overrides: Partial<EmailRecord> = {}): EmailRecord {
  return {
    id: "e1",
    session_id: "s1",
    thread_id: "t1",
    status: "sent",
    direction: "npc_to_player",
    sender_name: "Sender",
    sender_address: "s@example.com",
    recipient_address: "",
    subject: "Subject",
    body: "Body",
    attachments: [],
    author_role: "admin",
    created_at: new Date().toISOString(),
    sent_at: new Date().toISOString(),
    recipient: {
      email_id: "e1",
      target_role: "player_a",
      is_read_a: false,
      is_read_b: false,
      is_shared: false,
    },
    ...overrides,
  };
}

describe("asymmetric visibility", () => {
  it("evaluates target role and sharing rules", () => {
    expect(isTargetVisibleToPlayer("player_a", false, "player_a")).toBe(true);
    expect(isTargetVisibleToPlayer("player_a", false, "player_b")).toBe(false);
    expect(isTargetVisibleToPlayer("player_a", true, "player_b")).toBe(true);
    expect(isTargetVisibleToPlayer("both", false, "player_b")).toBe(true);
  });

  it("hides drafts and other player private emails until shared", () => {
    const draft = makeEmail({ id: "d1", status: "draft" });
    const privateA = makeEmail({
      id: "pa",
      recipient: { email_id: "pa", target_role: "player_a", is_read_a: false, is_read_b: false, is_shared: false },
    });
    const sharedA = makeEmail({
      id: "sa",
      recipient: { email_id: "sa", target_role: "player_a", is_read_a: false, is_read_b: false, is_shared: true },
    });

    const visibleToA = filterEmailsForPlayer([draft, privateA, sharedA], "player_a");
    expect(visibleToA.map((e) => e.id)).toEqual(["pa", "sa"]);

    const visibleToB = filterEmailsForPlayer([draft, privateA, sharedA], "player_b");
    expect(visibleToB.map((e) => e.id)).toEqual(["sa"]);
  });

  it("filters 3D artifact deliveries asymmetrically", () => {
    const deliveries: ArtifactDeliveryRecord[] = [
      {
        id: "del-a",
        artifact_id: "a1",
        target_role: "player_a",
        status: "delivered",
        tracking_label: "",
        is_unboxed_a: false,
        is_unboxed_b: false,
        is_shared: false,
        sent_at: new Date().toISOString(),
      },
      {
        id: "del-both",
        artifact_id: "a2",
        target_role: "both",
        status: "in_transit",
        tracking_label: "",
        is_unboxed_a: false,
        is_unboxed_b: false,
        is_shared: false,
        sent_at: new Date().toISOString(),
      },
    ];

    expect(filterDeliveriesForPlayer(deliveries, "player_a").map((d) => d.id)).toEqual([
      "del-a",
      "del-both",
    ]);
    expect(filterDeliveriesForPlayer(deliveries, "player_b").map((d) => d.id)).toEqual([
      "del-both",
    ]);
  });

  it("infers artifact media type from explicit value or file extension", () => {
    expect(inferArtifactMediaType("https://example.com/photo.jpg?v=1")).toBe("image");
    expect(inferArtifactMediaType("https://example.com/scan.PNG")).toBe("image");
    expect(inferArtifactMediaType("https://example.com/report.pdf")).toBe("document");
    expect(inferArtifactMediaType("https://example.com/notes.docx")).toBe("document");
    expect(inferArtifactMediaType("https://example.com/item.glb")).toBe("model");
    expect(inferArtifactMediaType("https://example.com/blob", "image")).toBe("image");
    expect(inferArtifactMediaType("https://example.com/blob", "document")).toBe("document");
  });

  it("returns stable investigator addresses for partner messaging", () => {
    expect(getInvestigatorEmailAddress("player_a")).toBe("investigator-a@agency.local");
    expect(getInvestigatorEmailAddress("player_b")).toBe("investigator-b@agency.local");
  });
});
