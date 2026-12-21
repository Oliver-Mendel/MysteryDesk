"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import {
  Box,
  ExternalLink,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Share2,
  Truck,
  Users,
  X,
} from "lucide-react";
import { inferArtifactMediaType } from "@/lib/visibility";
import type { ArtifactDeliveryRecord, PlayerRole } from "@/lib/types";

const ArtifactViewer3D = dynamic(
  () => import("@/components/ArtifactViewer3D").then((m) => m.ArtifactViewer3D),
  { ssr: false }
);

export default function PlayerFilesPage() {
  const [role, setRole] = useState<PlayerRole | null>(null);
  const [deliveries, setDeliveries] = useState<ArtifactDeliveryRecord[]>([]);
  const [selected, setSelected] = useState<ArtifactDeliveryRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFiles = useCallback(async () => {
    try {
      const [meRes, artRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/player/artifacts"),
      ]);
      if (meRes.ok) {
        const me = await meRes.json();
        setRole(me.role);
      }
      if (artRes.ok) {
        const data = await artRes.json();
        setDeliveries(data.deliveries || []);
        setError(null);
      } else {
        const data = await artRes.json();
        setError(data.error || "Could not load files.");
      }
    } catch {
      setError("Network error while loading files.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFiles();
    const timer = setInterval(loadFiles, 5000);
    return () => clearInterval(timer);
  }, [loadFiles]);

  function isOpened(delivery: ArtifactDeliveryRecord): boolean {
    if (!role) return false;
    return role === "player_a" ? delivery.is_unboxed_a : delivery.is_unboxed_b;
  }

  async function handleOpenFile(delivery: ArtifactDeliveryRecord) {
    if (delivery.status !== "delivered") return;
    setSelected(delivery);
    if (!isOpened(delivery)) {
      await fetch(`/api/player/artifacts/${delivery.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mark_unboxed: true }),
      });
      loadFiles();
    }
  }

  async function handleShare(delivery: ArtifactDeliveryRecord) {
    await fetch(`/api/player/artifacts/${delivery.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ share: true }),
    });
    loadFiles();
  }

  const selectedType = selected?.artifact
    ? inferArtifactMediaType(selected.artifact.model_url, selected.artifact.media_type)
    : "document";

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <header className="mb-6 border-b border-[var(--border)] pb-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--badge)]">
          Case Archive
        </p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight">Files</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Documents, photographs, and 3D scans assigned to your unit.
        </p>
      </header>

      {error && (
        <div className="mb-4 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-3 text-xs text-[var(--danger)]">
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-12 text-center text-sm text-[var(--muted)]">Loading files…</p>
      ) : deliveries.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/40 px-6 py-16 text-center">
          <FolderOpen className="mb-3 h-10 w-10 text-[var(--muted)]/40" />
          <p className="text-sm font-medium">No files in archive</p>
          <p className="mt-1 max-w-xs text-xs text-[var(--muted)]">
            Documents, photos, and 3D files routed to you will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {deliveries.map((delivery) => {
            const file = delivery.artifact;
            const delivered = delivery.status === "delivered";
            const opened = isOpened(delivery);
            const isShared = delivery.is_shared || delivery.target_role === "both";
            const fileType = file
              ? inferArtifactMediaType(file.model_url, file.media_type)
              : "document";

            const typeLabel =
              fileType === "image"
                ? "Photo"
                : fileType === "model"
                ? "3D Scan"
                : "Document";

            const TypeIcon =
              fileType === "image"
                ? ImageIcon
                : fileType === "model"
                ? Box
                : FileText;

            return (
              <div
                key={delivery.id}
                className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)]/60"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider ${
                        delivered
                          ? opened
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-blue-500/20 text-blue-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {delivered ? (
                        <>
                          <TypeIcon className="h-3 w-3" />
                          {opened ? typeLabel : `New ${typeLabel}`}
                        </>
                      ) : (
                        <>
                          <Truck className="h-3 w-3" />
                          In Transit
                        </>
                      )}
                    </span>

                    {isShared && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-[var(--muted)]">
                        <Users className="h-3 w-3" />
                        Shared
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-semibold">
                    {delivered ? file?.name : "Sealed Transfer"}
                  </h3>
                  {delivery.tracking_label && (
                    <p className="mt-1 font-mono text-[11px] text-blue-400">
                      {delivery.tracking_label}
                    </p>
                  )}
                  <p className="mt-2 line-clamp-2 text-xs text-[var(--muted)]">
                    {delivered
                      ? file?.description || `${typeLabel} added to case archive.`
                      : "File transfer is currently in transit."}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!delivered}
                    onClick={() => handleOpenFile(delivery)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <TypeIcon className="h-3.5 w-3.5" />
                    {delivered
                      ? fileType === "image"
                        ? "View Photo"
                        : fileType === "model"
                        ? "Inspect 3D"
                        : "Open File"
                      : "In Transit"}
                  </button>

                  {!isShared && (
                    <button
                      type="button"
                      onClick={() => handleShare(delivery)}
                      title="Share with partner"
                      className="rounded-lg border border-[var(--border)] p-2 text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-blue-400"
                    >
                      <Share2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* File Viewer Modal */}
      {selected && selected.artifact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6">
          <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] p-4">
              <div>
                <h3 className="text-lg font-semibold">{selected.artifact.name}</h3>
                {selected.artifact.description && (
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    {selected.artifact.description}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={selected.artifact.model_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open
                </a>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:text-[var(--text)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {selectedType === "image" ? (
                <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[#04070c] p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selected.artifact.model_url}
                    alt={selected.artifact.name}
                    className="mx-auto max-h-[65dvh] w-auto rounded object-contain"
                  />
                </div>
              ) : selectedType === "document" ? (
                <div className="space-y-3">
                  {/\.pdf(\?|$)/i.test(selected.artifact.model_url) ? (
                    <iframe
                      src={selected.artifact.model_url}
                      title={selected.artifact.name}
                      className="h-[65dvh] w-full rounded-lg border border-[var(--border)] bg-white"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] py-14 text-center">
                      <FileText className="mb-3 h-10 w-10 text-blue-400" />
                      <p className="text-sm font-medium">{selected.artifact.name}</p>
                      <p className="mt-1 max-w-sm text-xs text-[var(--muted)]">
                        Click below to view or download this document in a new tab.
                      </p>
                      <a
                        href={selected.artifact.model_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open / Download Document
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <ArtifactViewer3D
                    modelUrl={selected.artifact.model_url}
                    hotspots={selected.artifact.hotspots || []}
                    supportsUvLight={selected.artifact.supports_uv_light}
                    className="h-[55dvh] min-h-[320px] w-full"
                  />
                  <p className="mt-3 text-center text-[11px] text-[var(--muted)]">
                    Drag to rotate · Pinch or scroll to zoom · Tap numbered pins to inspect clues
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
