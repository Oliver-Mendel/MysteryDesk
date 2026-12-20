"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Edit3, Plus, Save, Trash2, Users } from "lucide-react";
import type { CharacterRecord, ContactVisibility } from "@/lib/types";

const VISIBILITY_LABELS: Record<ContactVisibility, string> = {
  both: "Both Investigators",
  player_a: "Investigator A Only",
  player_b: "Investigator B Only",
  none: "Hidden (Admin Only)",
};

export default function AdminCharactersPage() {
  const [characters, setCharacters] = useState<CharacterRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [emailAddress, setEmailAddress] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [visibleTo, setVisibleTo] = useState<ContactVisibility>("both");
  const [saving, setSaving] = useState(false);

  const loadCharacters = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/characters");
      if (res.ok) {
        const data = await res.json();
        setCharacters(data.characters || []);
        setError(null);
      } else {
        const data = await res.json();
        setError(data.error || "Could not load characters.");
      }
    } catch {
      setError("Network error while loading characters.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCharacters();
  }, [loadCharacters]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setEmailAddress("");
    setRoleTitle("");
    setVisibleTo("both");
  }

  function startEdit(char: CharacterRecord) {
    setEditingId(char.id);
    setName(char.name);
    setEmailAddress(char.email_address);
    setRoleTitle(char.role_title || "");
    setVisibleTo(char.visible_to);
    setNotice(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !emailAddress.trim()) {
      setError("Name and email address are required.");
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const payload = {
        name: name.trim(),
        email_address: emailAddress.trim(),
        role_title: roleTitle.trim(),
        visible_to: visibleTo,
      };

      const res = editingId
        ? await fetch(`/api/admin/characters/${editingId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/admin/characters", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save character.");
        return;
      }

      setNotice(editingId ? "Character updated." : "Character added.");
      resetForm();
      await loadCharacters();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/admin/characters/${id}`, { method: "DELETE" });
    if (editingId === id) resetForm();
    loadCharacters();
  }

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Characters &amp; Contacts</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Create recurring characters with consistent names and email addresses. They appear in
            the email composer dropdown and (if visible) in the investigators&apos; contact list.
          </p>
        </div>
        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs hover:bg-[var(--surface-2)]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Character
          </button>
        )}
      </header>

      {error && (
        <div className="mb-4 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-3 text-xs text-[var(--danger)]">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <form
          onSubmit={handleSubmit}
          className="h-fit rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
        >
          <h3 className="mb-4 text-sm font-semibold">
            {editingId ? "Edit Character" : "Add Character"}
          </h3>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Dr. Elena Reyes"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">Email Address *</label>
              <input
                required
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                placeholder="e.g. e.reyes@coroner.gov"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">
                Title / Role (optional)
              </label>
              <input
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. Medical Examiner"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">
                Visible in Investigator Contacts
              </label>
              <select
                value={visibleTo}
                onChange={(e) => setVisibleTo(e.target.value as ContactVisibility)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
              >
                <option value="both">Both Investigators</option>
                <option value="player_a">Investigator A Only</option>
                <option value="player_b">Investigator B Only</option>
                <option value="none">Hidden (Admin Only)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {editingId ? "Update Character" : "Save Character"}
            </button>
          </div>
        </form>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h3 className="mb-3 text-sm font-semibold">Directory ({characters.length})</h3>
          {loading ? (
            <p className="py-10 text-center text-xs text-[var(--muted)]">Loading…</p>
          ) : characters.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="mb-3 h-9 w-9 text-[var(--muted)]/40" />
              <p className="text-sm font-medium">No characters yet</p>
              <p className="mt-1 max-w-xs text-xs text-[var(--muted)]">
                Add characters on the left to keep names and emails consistent across messages.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {characters.map((char) => (
                <div
                  key={char.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{char.name}</p>
                    <p className="truncate font-mono text-xs text-[var(--accent)]">
                      {char.email_address}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--muted)]">
                      {char.role_title ? `${char.role_title} · ` : ""}
                      {VISIBILITY_LABELS[char.visible_to]}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEdit(char)}
                      className="flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs hover:bg-[var(--surface-2)]"
                    >
                      <Edit3 className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(char.id)}
                      className="rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--danger)]"
                      title="Delete character"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
