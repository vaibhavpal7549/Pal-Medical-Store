"use client";

import { useEffect, useState, useCallback, type FormEvent, type ChangeEvent } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import AdminShell, { type CurrentAdminUser } from "@/components/admin/AdminShell";
import { LICENCE_FORM_TYPES, STORE_DEFAULTS } from "@/lib/constants";

interface LicenceRecord {
  id: string;
  formType: string;
  licenceNumber: string;
  licenceHolder: string;
  premisesAddress: string;
  issuingAuthority: string;
  issueDate: string;
  expiryDate: string;
  daysToExpiry: number | null;
  isVerified: boolean;
  showOnPublicPage: boolean;
  notes: string;
  hasDocument: boolean;
  documentFileName: string;
}

const emptyForm = {
  formType: LICENCE_FORM_TYPES[0] as string,
  licenceNumber: "",
  licenceHolder: "",
  premisesAddress: STORE_DEFAULTS.address as string,
  issuingAuthority: "",
  issueDate: "",
  expiryDate: "",
  showOnPublicPage: false,
  notes: "",
  documentFileName: "",
  documentMimeType: "",
  documentBase64: "",
};

export default function AdminLicencesPage() {
  const [items, setItems] = useState<LicenceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/licences", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load licences");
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

  const handleDocUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
      setMsg({ type: "err", text: "Allowed document types: PDF, JPG, PNG." });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setMsg({ type: "err", text: "Document must be 2 MB or smaller." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        documentFileName: file.name,
        documentMimeType: file.type,
        documentBase64: String(reader.result || ""),
      }));
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (l: LicenceRecord) => {
    setEditingId(l.id);
    setForm({
      formType: l.formType,
      licenceNumber: l.licenceNumber,
      licenceHolder: l.licenceHolder,
      premisesAddress: l.premisesAddress,
      issuingAuthority: l.issuingAuthority,
      issueDate: l.issueDate,
      expiryDate: l.expiryDate,
      showOnPublicPage: l.showOnPublicPage,
      notes: l.notes,
      documentFileName: l.documentFileName,
      documentMimeType: "",
      documentBase64: "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const payload: Record<string, unknown> = {
        formType: form.formType,
        licenceNumber: form.licenceNumber,
        licenceHolder: form.licenceHolder,
        premisesAddress: form.premisesAddress,
        issuingAuthority: form.issuingAuthority,
        issueDate: form.issueDate || null,
        expiryDate: form.expiryDate || null,
        showOnPublicPage: form.showOnPublicPage,
        notes: form.notes,
      };
      if (form.documentBase64) {
        payload.documentFileName = form.documentFileName;
        payload.documentMimeType = form.documentMimeType;
        payload.documentBase64 = form.documentBase64;
      }

      const url = editingId ? `/api/admin/licences/${editingId}` : "/api/admin/licences";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Save failed");
      setModalOpen(false);
      setMsg({ type: "ok", text: editingId ? "Licence updated." : "Licence added (pending verification)." });
      loadData();
    } catch (e) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "Save failed" });
    } finally {
      setSaving(false);
    }
  };

  const toggleVerify = async (l: LicenceRecord) => {
    const res = await fetch(`/api/admin/licences/${l.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        isVerified: !l.isVerified,
        showOnPublicPage: !l.isVerified ? l.showOnPublicPage : false,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Verification update failed." });
      return;
    }
    loadData();
  };

  const togglePublic = async (l: LicenceRecord) => {
    const res = await fetch(`/api/admin/licences/${l.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ showOnPublicPage: !l.showOnPublicPage }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Update failed." });
      return;
    }
    loadData();
  };

  const handleDelete = async (id: string, num: string) => {
    if (!window.confirm(`Delete licence record "${num}"?`)) return;
    const res = await fetch(`/api/admin/licences/${id}`, { method: "DELETE" });
    if (res.ok) loadData();
  };

  return (
    <AdminShell
      title="Drug Licence Management"
      subtitle="Manage Form 20/21 licences, private supporting documents, verification, and expiry alerts"
      allowedRoles={["SUPERADMIN", "CONTENT_MANAGER"]}
    >
      {(user: CurrentAdminUser) => (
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
              Supporting documents are stored <strong>privately</strong> and can
              only be downloaded by authenticated admins. Only{" "}
              <strong>SUPERADMIN</strong>-verified licences marked public appear
              on <code>/compliance</code>.
            </p>
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Licence
            </button>
          </div>

          {loading ? (
            <div className="py-12 text-center text-slate-500 text-sm">Loading...</div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
              No drug licence records added yet.
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((l) => (
                <div
                  key={l.id}
                  className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="font-bold text-slate-900">{l.formType}</div>
                      <div className="text-sm text-slate-700">
                        Licence No.: <strong>{l.licenceNumber}</strong> · Holder:{" "}
                        {l.licenceHolder}
                      </div>
                      <div className="text-xs text-slate-500">
                        Issued: {l.issueDate || "—"} · Expiry: {l.expiryDate || "N/A"}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {l.daysToExpiry !== null && l.daysToExpiry <= 60 && (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                            l.daysToExpiry < 0
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {l.daysToExpiry < 0
                            ? "Expired"
                            : `Expires in ${l.daysToExpiry}d`}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                          l.isVerified
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {l.isVerified ? "Verified" : "Pending Verification"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {l.hasDocument && (
                        <a
                          href={`/api/admin/licences/${l.id}/document`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Private Document ({l.documentFileName})
                        </a>
                      )}
                      {user.role === "SUPERADMIN" && (
                        <button
                          type="button"
                          onClick={() => toggleVerify(l)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 text-emerald-700 font-semibold hover:bg-emerald-50 cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {l.isVerified ? "Mark Unverified" : "Verify Licence"}
                        </button>
                      )}
                      {l.isVerified && (
                        <button
                          type="button"
                          onClick={() => togglePublic(l)}
                          className="px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 font-semibold hover:bg-blue-50 cursor-pointer"
                        >
                          {l.showOnPublicPage ? "Hide from Public" : "Show on Public"}
                        </button>
                      )}
                    </div>

                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(l)}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {user.role === "SUPERADMIN" && (
                        <button
                          type="button"
                          onClick={() => handleDelete(l.id, l.licenceNumber)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {modalOpen && (
            <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold">
                    {editingId ? "Edit Licence" : "Add Drug Licence"}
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
                  <div>
                    <label className="block font-semibold mb-1">Licence Form Type *</label>
                    <select
                      value={form.formType}
                      onChange={(e) => setForm({ ...form, formType: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300"
                    >
                      {LICENCE_FORM_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold mb-1">Licence Number *</label>
                      <input
                        required
                        value={form.licenceNumber}
                        onChange={(e) =>
                          setForm({ ...form, licenceNumber: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Licence Holder *</label>
                      <input
                        required
                        value={form.licenceHolder}
                        onChange={(e) =>
                          setForm({ ...form, licenceHolder: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Licensed Premises Address *</label>
                    <textarea
                      required
                      rows={2}
                      value={form.premisesAddress}
                      onChange={(e) =>
                        setForm({ ...form, premisesAddress: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Issuing Authority</label>
                    <input
                      value={form.issuingAuthority}
                      onChange={(e) =>
                        setForm({ ...form, issuingAuthority: e.target.value })
                      }
                      placeholder="e.g., UP FSDA / Licensing Authority"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold mb-1">Issue Date</label>
                      <input
                        type="date"
                        value={form.issueDate}
                        onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Expiry Date (if applicable)</label>
                      <input
                        type="date"
                        value={form.expiryDate}
                        onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Supporting Document (Private — PDF / JPG / PNG ≤ 2MB)
                    </label>
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold cursor-pointer">
                      <Upload className="w-4 h-4" />
                      {form.documentFileName || "Upload Document"}
                      <input
                        type="file"
                        accept="application/pdf,image/jpeg,image/png"
                        onChange={handleDocUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Notes</label>
                    <textarea
                      rows={2}
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300"
                    />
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
                      {saving ? "Saving..." : "Save Licence"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
