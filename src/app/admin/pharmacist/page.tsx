"use client";

import { useEffect, useState, useCallback, type FormEvent, type ChangeEvent } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, X, Upload, CheckCircle2 } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";

interface PharmacistRecord {
  id: string;
  fullName: string;
  registrationNumber: string;
  pharmacyCouncil: string;
  registrationValidUntil: string;
  qualification: string;
  bio: string;
  photoDataUrl: string;
  isVerified: boolean;
  isActive: boolean;
  isPrimary: boolean;
}

const emptyForm = {
  fullName: "",
  registrationNumber: "",
  pharmacyCouncil: "",
  registrationValidUntil: "",
  qualification: "",
  bio: "",
  photoDataUrl: "",
  isVerified: false,
  isActive: true,
  isPrimary: false,
};

const MAX_PHARMACIST_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Compresses large phone photos to a crisp max-1200px JPEG so uploads stay fast
 * and safely under Vercel's 4.5 MB serverless request body limit.
 */
function readAndOptimizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected image."));
    reader.onload = () => {
      const originalDataUrl = String(reader.result || "");
      // Keep small images (< 800 KB) untouched
      if (file.size <= 800 * 1024) {
        resolve(originalDataUrl);
        return;
      }

      const img = new window.Image();
      img.onerror = () => resolve(originalDataUrl);
      img.onload = () => {
        try {
          const maxDim = 1200;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) return resolve(originalDataUrl);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", 0.85));
        } catch {
          resolve(originalDataUrl);
        }
      };
      img.src = originalDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export default function AdminPharmacistPage() {
  const [items, setItems] = useState<PharmacistRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [photoError, setPhotoError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/pharmacists", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load");
      setItems(json.items || []);
    } catch (e) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "Load error" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoError("Allowed photo formats: JPG, PNG, or WebP.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_PHARMACIST_PHOTO_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      setPhotoError(`Image size must be 5 MB or smaller (selected: ${sizeMb} MB).`);
      e.target.value = "";
      return;
    }
    try {
      const optimized = await readAndOptimizePhoto(file);
      setForm((prev) => ({ ...prev, photoDataUrl: optimized }));
    } catch {
      setPhotoError("Could not process selected photo. Please try another image.");
    } finally {
      e.target.value = "";
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setPhotoError("");
    setModalOpen(true);
  };

  const openEdit = (p: PharmacistRecord) => {
    setEditingId(p.id);
    setPhotoError("");
    setForm({
      fullName: p.fullName,
      registrationNumber: p.registrationNumber,
      pharmacyCouncil: p.pharmacyCouncil,
      registrationValidUntil: p.registrationValidUntil,
      qualification: p.qualification,
      bio: p.bio,
      photoDataUrl: p.photoDataUrl,
      isVerified: p.isVerified,
      isActive: p.isActive,
      isPrimary: p.isPrimary,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const url = editingId
        ? `/api/admin/pharmacists/${editingId}`
        : "/api/admin/pharmacists";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Save failed");
      setModalOpen(false);
      setMsg({ type: "ok", text: editingId ? "Pharmacist updated." : "Pharmacist added." });
      loadData();
    } catch (e) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "Save failed" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete pharmacist record "${name}"?`)) return;
    const res = await fetch(`/api/admin/pharmacists/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMsg({ type: "ok", text: "Record deleted." });
      loadData();
    }
  };

  return (
    <AdminShell
      title="Pharmacist Management"
      subtitle="Upload actual pharmacist photograph and manage verified registration records"
      allowedRoles={["SUPERADMIN", "CONTENT_MANAGER"]}
    >
      <div className="space-y-5">
        {msg && (
          <div
            className={`rounded-xl px-4 py-3 text-sm border ${
              msg.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {msg.text}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-600 leading-relaxed">
            Only records marked <strong>Active</strong> and{" "}
            <strong>Verified</strong> appear on the public{" "}
            <code>/pharmacist</code> and <code>/compliance</code> pages. Do not
            upload stock photographs.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Pharmacist
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-500 text-sm">Loading...</div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 sm:p-10 text-center text-sm text-slate-500">
            No pharmacist records yet. Click &ldquo;Add Pharmacist&rdquo; to add
            the verified pharmacist profile.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-start gap-4"
              >
                <div className="w-full sm:w-auto flex items-start justify-between gap-3">
                  {p.photoDataUrl ? (
                    <Image
                      src={p.photoDataUrl}
                      alt={p.fullName}
                      width={84}
                      height={84}
                      unoptimized
                      className="w-20 h-20 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-slate-100 flex items-center justify-center text-[11px] text-slate-500 text-center p-2 shrink-0">
                      No Photo
                    </div>
                  )}
                  <div className="flex sm:hidden gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                      aria-label={`Edit ${p.fullName}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id, p.fullName)}
                      className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Delete ${p.fullName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-w-0 w-full space-y-1.5 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-slate-900 break-words min-w-0">
                      {p.fullName}
                    </div>
                    <div className="hidden sm:flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                        aria-label={`Edit ${p.fullName}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id, p.fullName)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        aria-label={`Delete ${p.fullName}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 break-words">
                    Reg. No.: <strong>{p.registrationNumber}</strong>
                  </div>
                  <div className="text-xs text-slate-600 break-words">
                    {p.pharmacyCouncil}
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {p.isVerified ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" /> Verified
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        Unverified
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                      {p.isActive ? "Active" : "Inactive"}
                    </span>
                    {p.isPrimary && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700">
                        Primary
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-none sm:rounded-2xl border-0 sm:border border-slate-200 shadow-2xl w-full max-w-xl h-[100dvh] sm:h-auto sm:max-h-[90vh] flex flex-col overflow-hidden">
            {/* Sticky Header */}
            <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 bg-white">
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
                  {editingId ? "Edit Pharmacist" : "Add Pharmacist"}
                </h2>
                <p className="text-[11px] text-slate-500 sm:hidden">
                  Actual photo &amp; verified council registration
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form
              id="pharmacist-form"
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-4 text-sm"
            >
              {/* Photo Upload Row */}
              <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                {form.photoDataUrl ? (
                  <Image
                    src={form.photoDataUrl}
                    alt="Preview"
                    width={84}
                    height={84}
                    unoptimized
                    className="w-20 h-20 rounded-xl object-cover border border-slate-300 shrink-0"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-xl bg-white border border-dashed border-slate-300 flex items-center justify-center text-[11px] text-slate-500 shrink-0">
                    No photo
                  </div>
                )}
                <div className="w-full sm:w-auto flex flex-col gap-2">
                  <label className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer">
                    <Upload className="w-4 h-4 shrink-0" />
                    Upload Actual Photo (≤5MB)
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoUpload}
                      className="sr-only"
                    />
                  </label>
                  {form.photoDataUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoError("");
                        setForm((prev) => ({ ...prev, photoDataUrl: "" }));
                      }}
                      className="text-xs font-semibold text-rose-600 hover:underline self-center sm:self-start cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                  {photoError && (
                    <p
                      role="alert"
                      className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 text-center sm:text-left"
                    >
                      {photoError}
                    </p>
                  )}
                </div>
              </div>

              {/* Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div className="sm:col-span-2 min-w-0">
                  <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                    Registration Number *
                  </label>
                  <input
                    required
                    value={form.registrationNumber}
                    onChange={(e) =>
                      setForm({ ...form, registrationNumber: e.target.value })
                    }
                    className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                    Valid Until
                  </label>
                  <input
                    type="date"
                    value={form.registrationValidUntil}
                    onChange={(e) =>
                      setForm({ ...form, registrationValidUntil: e.target.value })
                    }
                    className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
                <div className="sm:col-span-2 min-w-0">
                  <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                    Pharmacy Council *
                  </label>
                  <input
                    required
                    value={form.pharmacyCouncil}
                    onChange={(e) =>
                      setForm({ ...form, pharmacyCouncil: e.target.value })
                    }
                    placeholder="e.g., Uttar Pradesh Pharmacy Council"
                    className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
                <div className="sm:col-span-2 min-w-0">
                  <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                    Qualification
                  </label>
                  <input
                    value={form.qualification}
                    onChange={(e) =>
                      setForm({ ...form, qualification: e.target.value })
                    }
                    placeholder="e.g., D.Pharm / B.Pharm"
                    className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
                <div className="sm:col-span-2 min-w-0">
                  <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                    Short Bio
                  </label>
                  <textarea
                    rows={3}
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 resize-none"
                  />
                </div>
              </div>

              {/* Checkboxes */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm">
                <label className="inline-flex items-center gap-2.5 font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-emerald-600 shrink-0"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Active
                </label>
                <label className="inline-flex items-center gap-2.5 font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-emerald-600 shrink-0"
                    checked={form.isPrimary}
                    onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })}
                  />
                  Primary pharmacist
                </label>
                <label className="inline-flex items-center gap-2.5 font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-emerald-600 shrink-0"
                    checked={form.isVerified}
                    onChange={(e) => setForm({ ...form, isVerified: e.target.checked })}
                  />
                  Registration verified (publish publicly)
                </label>
              </div>
            </form>

            {/* Sticky Footer Actions */}
            <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-t border-slate-200 bg-white shrink-0 grid grid-cols-2 sm:flex sm:justify-end gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-3 sm:py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="pharmacist-form"
                disabled={saving}
                className="px-5 py-3 sm:py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                {saving ? "Saving..." : "Save Pharmacist"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
