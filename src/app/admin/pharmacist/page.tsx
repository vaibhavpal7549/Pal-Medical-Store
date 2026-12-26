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

export default function AdminPharmacistPage() {
  const [items, setItems] = useState<PharmacistRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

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

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMsg({ type: "err", text: "Allowed photo formats: JPG, PNG, or WebP." });
      return;
    }
    if (file.size > 1024 * 1024) {
      setMsg({ type: "err", text: "Photo must be 1 MB or smaller." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, photoDataUrl: String(reader.result || "") }));
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (p: PharmacistRecord) => {
    setEditingId(p.id);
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

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-600">
            Only records marked <strong>Active</strong> and{" "}
            <strong>Verified</strong> appear on the public{" "}
            <code>/pharmacist</code> and <code>/compliance</code> pages. Do not
            upload stock photographs.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Pharmacist
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-500 text-sm">Loading...</div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
            No pharmacist records yet. Click &ldquo;Add Pharmacist&rdquo; to add
            the verified pharmacist profile.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex gap-4"
              >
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
                <div className="flex-1 min-w-0 space-y-1.5 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-slate-900 truncate">{p.fullName}</div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id, p.fullName)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="text-xs text-slate-600">
                    Reg. No.: <strong>{p.registrationNumber}</strong>
                  </div>
                  <div className="text-xs text-slate-600">{p.pharmacyCouncil}</div>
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
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">
                {editingId ? "Edit Pharmacist" : "Add Pharmacist"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-sm">
              <div className="flex items-center gap-4">
                {form.photoDataUrl ? (
                  <Image
                    src={form.photoDataUrl}
                    alt="Preview"
                    width={72}
                    height={72}
                    unoptimized
                    className="w-18 h-18 rounded-xl object-cover border border-slate-300"
                  />
                ) : (
                  <div className="w-18 h-18 rounded-xl bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-[11px] text-slate-500">
                    No photo
                  </div>
                )}
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Upload Actual Photo (≤1MB)
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Full Name *</label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Registration Number *</label>
                  <input
                    required
                    value={form.registrationNumber}
                    onChange={(e) =>
                      setForm({ ...form, registrationNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Valid Until</label>
                  <input
                    type="date"
                    value={form.registrationValidUntil}
                    onChange={(e) =>
                      setForm({ ...form, registrationValidUntil: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Pharmacy Council *</label>
                  <input
                    required
                    value={form.pharmacyCouncil}
                    onChange={(e) =>
                      setForm({ ...form, pharmacyCouncil: e.target.value })
                    }
                    placeholder="e.g., Uttar Pradesh Pharmacy Council"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Qualification</label>
                  <input
                    value={form.qualification}
                    onChange={(e) =>
                      setForm({ ...form, qualification: e.target.value })
                    }
                    placeholder="e.g., D.Pharm / B.Pharm"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Short Bio</label>
                  <textarea
                    rows={2}
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-1">
                <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Active
                </label>
                <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isPrimary}
                    onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })}
                  />
                  Primary pharmacist
                </label>
                <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isVerified}
                    onChange={(e) => setForm({ ...form, isVerified: e.target.checked })}
                  />
                  Registration verified (publish publicly)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Pharmacist"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
