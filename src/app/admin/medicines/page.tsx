"use client";

import { useState, useEffect, useCallback, type FormEvent } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  Camera,
} from "lucide-react";
import AdminShell, { type CurrentAdminUser } from "@/components/admin/AdminShell";
import CameraScannerModal from "@/components/admin/CameraScannerModal";
import { MEDICINE_CATEGORIES, DOSAGE_FORMS } from "@/lib/constants";

interface MedicineItem {
  id: string;
  medicineName: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  category: string;
  composition: string;
  strength: string;
  dosageForm: string;
  mrp: number | null;
  mrpVerified: boolean;
  availability: "Available" | "Out of Stock";
  isPublished: boolean;
  isActive: boolean;
  notes: string;
  lastUpdatedAt: string;
}

const emptyForm = {
  medicineName: "",
  brandName: "",
  genericName: "",
  manufacturer: "",
  category: "Prescription Medicines",
  composition: "",
  strength: "",
  dosageForm: "Tablet",
  mrp: "",
  mrpVerified: false,
  availability: "Available" as "Available" | "Out of Stock",
  isPublished: true,
  notes: "",
};

export default function AdminMedicinesPage() {
  const [items, setItems] = useState<MedicineItem[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const loadMedicines = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "50" });
      if (q.trim()) params.set("q", q.trim());
      if (categoryFilter !== "all") params.set("category", categoryFilter);
      const res = await fetch(`/api/admin/medicines?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load medicines");
      setItems(json.items || []);
      setTotal(json.total || 0);
      setSelectedIds([]);
    } catch (e) {
      setMessage({
        type: "err",
        text: e instanceof Error ? e.message : "Load error",
      });
    } finally {
      setLoading(false);
    }
  }, [q, categoryFilter]);

  useEffect(() => {
    const t = setTimeout(loadMedicines, 250);
    return () => clearTimeout(t);
  }, [loadMedicines]);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (m: MedicineItem) => {
    setEditingId(m.id);
    setForm({
      medicineName: m.medicineName,
      brandName: m.brandName,
      genericName: m.genericName,
      manufacturer: m.manufacturer,
      category: m.category,
      composition: m.composition,
      strength: m.strength,
      dosageForm: m.dosageForm,
      mrp: m.mrp !== null ? String(m.mrp) : "",
      mrpVerified: m.mrpVerified,
      availability: m.availability,
      isPublished: m.isPublished,
      notes: m.notes,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        ...form,
        mrp: form.mrp.trim() === "" ? null : Number(form.mrp),
      };
      const url = editingId
        ? `/api/admin/medicines/${editingId}`
        : "/api/admin/medicines";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Save failed");
      setModalOpen(false);
      setMessage({
        type: "ok",
        text: editingId ? "Medicine updated." : "Medicine added.",
      });
      loadMedicines();
    } catch (e) {
      setMessage({
        type: "err",
        text: e instanceof Error ? e.message : "Save failed",
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (m: MedicineItem) => {
    const next = m.availability === "Available" ? "Out of Stock" : "Available";
    const res = await fetch(`/api/admin/medicines/${m.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ availability: next }),
    });
    if (res.ok) loadMedicines();
  };

  const togglePublished = async (m: MedicineItem) => {
    const res = await fetch(`/api/admin/medicines/${m.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !m.isPublished }),
    });
    if (res.ok) loadMedicines();
  };

  const handleDeactivate = async (id: string, name: string) => {
    if (!window.confirm(`Deactivate "${name}" from active inventory?`)) return;
    const res = await fetch(`/api/admin/medicines/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMessage({ type: "ok", text: `"${name}" deactivated.` });
      loadMedicines();
    }
  };

  const allVisibleSelected =
    items.length > 0 && items.every((m) => selectedIds.includes(m.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((m) => m.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async (hard: boolean) => {
    if (selectedIds.length === 0) return;
    const actionLabel = hard
      ? `PERMANENTLY delete ${selectedIds.length} selected medicine(s)? This cannot be undone.`
      : `Remove/deactivate ${selectedIds.length} selected medicine(s) from active inventory and public site?`;
    if (!window.confirm(actionLabel)) return;

    setBulkDeleting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/medicines/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds, hard }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Bulk delete failed.");
      setMessage({
        type: "ok",
        text: hard
          ? `Permanently deleted ${json.affectedCount} medicine(s).`
          : `Removed ${json.affectedCount} medicine(s) from active inventory.`,
      });
      setSelectedIds([]);
      await loadMedicines();
    } catch (e) {
      setMessage({
        type: "err",
        text: e instanceof Error ? e.message : "Bulk delete failed.",
      });
    } finally {
      setBulkDeleting(false);
    }
  };

  return (
    <AdminShell
      title="Medicine Management"
      subtitle="Add, edit, toggle stock availability, and control public visibility"
      allowedRoles={["SUPERADMIN", "INVENTORY_MANAGER"]}
    >
      {(user: CurrentAdminUser) => (
        <>
      <div className="space-y-5">
        {message && (
          <div
            className={`rounded-xl px-4 py-3 text-sm border ${
              message.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Controls */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap gap-3 items-center justify-between shadow-xs">
          <div className="flex flex-wrap gap-3 flex-1 min-w-[260px]">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search medicine, brand, generic..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            >
              <option value="all">All Categories</option>
              {MEDICINE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
            <button
              type="button"
              id="admin-scan-medicine-btn"
              onClick={() => setScannerOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 sm:py-2 rounded-xl border border-emerald-600 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
              title="Scan medicine strip with camera"
            >
              <Camera className="w-4 h-4 shrink-0" />
              Scan Medicine
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              Add Medicine
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-4 sm:px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
            <div className="text-xs font-semibold text-slate-500">
              Showing {items.length} of {total} active medicines
            </div>

            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
                  {selectedIds.length} selected
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  disabled={bulkDeleting}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => void handleBulkDelete(false)}
                  disabled={bulkDeleting}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Selected
                </button>
                {user.role === "SUPERADMIN" && (
                  <button
                    type="button"
                    onClick={() => void handleBulkDelete(true)}
                    disabled={bulkDeleting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Permanently
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[820px]">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="pl-4 pr-2 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all visible medicines"
                      className="w-4 h-4 accent-emerald-600 cursor-pointer"
                    />
                  </th>
                  <th className="px-4 py-3">Medicine</th>
                  <th className="px-4 py-3">Generic / Mfg</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">MRP</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Public</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      Loading medicines...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      No medicines found. Click &ldquo;Add Medicine&rdquo; or use Bulk Upload.
                    </td>
                  </tr>
                ) : (
                  items.map((m) => (
                    <tr
                      key={m.id}
                      className={
                        selectedIds.includes(m.id)
                          ? "bg-rose-50/40"
                          : "hover:bg-slate-50/70"
                      }
                    >
                      <td className="pl-4 pr-2 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(m.id)}
                          onChange={() => toggleSelectOne(m.id)}
                          aria-label={`Select ${m.medicineName}`}
                          className="w-4 h-4 accent-rose-600 cursor-pointer"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{m.medicineName}</div>
                        <div className="text-xs text-slate-500">
                          {[m.brandName, m.strength, m.dosageForm]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div>{m.genericName || "—"}</div>
                        <div className="text-slate-400">{m.manufacturer || ""}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{m.category}</td>
                      <td className="px-4 py-3 text-xs">
                        {m.mrp !== null ? (
                          <div>
                            <span className="font-semibold">₹{m.mrp.toFixed(2)}</span>
                            <span className="block text-[10px] text-slate-400">
                              {m.mrpVerified ? "Verified" : "Unverified"}
                            </span>
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleStatus(m)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold cursor-pointer ${
                            m.availability === "Available"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          {m.availability === "Available" ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          {m.availability}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => togglePublished(m)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                            m.isPublished
                              ? "bg-blue-50 text-blue-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {m.isPublished ? (
                            <>
                              <Eye className="w-3.5 h-3.5" /> Visible
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" /> Hidden
                            </>
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                          aria-label="Edit medicine"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeactivate(m.id, m.medicineName)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                          aria-label="Deactivate medicine"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingId ? "Edit Medicine" : "Add New Medicine"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Medicine Name *</label>
                <input
                  required
                  value={form.medicineName}
                  onChange={(e) => setForm({ ...form, medicineName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Brand Name</label>
                <input
                  value={form.brandName}
                  onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Generic Name</label>
                <input
                  value={form.genericName}
                  onChange={(e) => setForm({ ...form, genericName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Manufacturer</label>
                <input
                  value={form.manufacturer}
                  onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                >
                  {MEDICINE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Composition</label>
                <input
                  value={form.composition}
                  onChange={(e) => setForm({ ...form, composition: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Strength</label>
                <input
                  value={form.strength}
                  onChange={(e) => setForm({ ...form, strength: e.target.value })}
                  placeholder="e.g., 500 mg"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Dosage Form</label>
                <select
                  value={form.dosageForm}
                  onChange={(e) => setForm({ ...form, dosageForm: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                >
                  {DOSAGE_FORMS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">MRP (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.mrp}
                  onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                  placeholder="Leave blank if unverified"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Stock Status *</label>
                <select
                  value={form.availability}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      availability: e.target.value as "Available" | "Out of Stock",
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                >
                  <option value="Available">Available</option>
                  <option value="Out of Stock">Out of Stock</option>
                </select>
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-6 pt-1">
                <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.mrpVerified}
                    onChange={(e) => setForm({ ...form, mrpVerified: e.target.checked })}
                  />
                  MRP verified (show publicly)
                </label>
                <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  />
                  Visible on public website
                </label>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Internal Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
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
                  {saving ? "Saving..." : "Save Medicine"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <CameraScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onMedicineAdded={() => {
          void loadMedicines();
        }}
      />
        </>
      )}
    </AdminShell>
  );
}
