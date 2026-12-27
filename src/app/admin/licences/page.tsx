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
  const [docError, setDocError] = useState("");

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
    setDocError("");
    if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
      setDocError("Allowed document types: PDF, JPG, PNG.");
      e.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      setDocError(`Document must be 2 MB or smaller (selected: ${sizeMb} MB).`);
      e.target.value = "";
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
    setDocError("");
    setModalOpen(true);
  };

  const openEdit = (l: LicenceRecord) => {
    setEditingId(l.id);
    setDocError("");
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

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-600 leading-relaxed">
              Supporting documents are stored <strong>privately</strong> and can
              only be downloaded by authenticated admins. Only{" "}
              <strong>SUPERADMIN</strong>-verified licences marked public appear
              on <code>/compliance</code>.
            </p>
            <button
              type="button"
              onClick={openAdd}
              className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Licence
            </button>
          </div>

          {loading ? (
            <div className="py-12 text-center text-slate-500 text-sm">Loading...</div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 sm:p-10 text-center text-sm text-slate-500">
              No drug licence records added yet.
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((l) => (
                <div
                  key={l.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="font-bold text-slate-900 break-words">
                        {l.formType}
                      </div>
                      <div className="text-xs sm:text-sm text-slate-700 break-words">
                        Licence No.: <strong>{l.licenceNumber}</strong> · Holder:{" "}
                        {l.licenceHolder}
                      </div>
                      <div className="text-xs text-slate-500">
                        Issued: {l.issueDate || "—"} · Expiry: {l.expiryDate || "N/A"}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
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

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-slate-100 text-xs">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      {l.hasDocument && (
                        <a
                          href={`/api/admin/licences/${l.id}/document`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 font-semibold text-slate-700 hover:bg-slate-50 max-w-full"
                        >
                          <Download className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            Private Document ({l.documentFileName})
                          </span>
                        </a>
                      )}
                      {user.role === "SUPERADMIN" && (
                        <button
                          type="button"
                          onClick={() => toggleVerify(l)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 text-emerald-700 font-semibold hover:bg-emerald-50 cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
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

                    <div className="flex gap-1.5 self-end sm:self-auto shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(l)}
                        className="p-2 sm:p-1.5 rounded-lg border sm:border-0 border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        aria-label={`Edit ${l.licenceNumber}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {user.role === "SUPERADMIN" && (
                        <button
                          type="button"
                          onClick={() => handleDelete(l.id, l.licenceNumber)}
                          className="p-2 sm:p-1.5 rounded-lg border sm:border-0 border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          aria-label={`Delete ${l.licenceNumber}`}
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
            <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
              <div className="bg-white rounded-none sm:rounded-2xl border-0 sm:border border-slate-200 shadow-2xl w-full max-w-xl h-[100dvh] sm:h-auto sm:max-h-[90vh] flex flex-col overflow-hidden">
                {/* Sticky Header */}
                <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 bg-white">
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
                      {editingId ? "Edit Licence" : "Add Drug Licence"}
                    </h2>
                    <p className="text-[11px] text-slate-500 sm:hidden">
                      Form 20 / 21 details &amp; private document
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

                {/* Scrollable Body */}
                <form
                  id="licence-form"
                  onSubmit={handleSubmit}
                  className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-4 text-sm"
                >
                  <div className="min-w-0">
                    <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                      Licence Form Type *
                    </label>
                    <select
                      value={form.formType}
                      onChange={(e) => setForm({ ...form, formType: e.target.value })}
                      className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    >
                      {LICENCE_FORM_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                    <div className="min-w-0">
                      <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                        Licence Number *
                      </label>
                      <input
                        required
                        value={form.licenceNumber}
                        onChange={(e) =>
                          setForm({ ...form, licenceNumber: e.target.value })
                        }
                        className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                        Licence Holder *
                      </label>
                      <input
                        required
                        value={form.licenceHolder}
                        onChange={(e) =>
                          setForm({ ...form, licenceHolder: e.target.value })
                        }
                        className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                      />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                      Licensed Premises Address *
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={form.premisesAddress}
                      onChange={(e) =>
                        setForm({ ...form, premisesAddress: e.target.value })
                      }
                      className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 resize-none"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                      Issuing Authority
                    </label>
                    <input
                      value={form.issuingAuthority}
                      onChange={(e) =>
                        setForm({ ...form, issuingAuthority: e.target.value })
                      }
                      placeholder="e.g., UP FSDA / Licensing Authority"
                      className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                    <div className="min-w-0">
                      <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                        Issue Date
                      </label>
                      <input
                        type="date"
                        value={form.issueDate}
                        onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                        className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                        Expiry Date (if applicable)
                      </label>
                      <input
                        type="date"
                        value={form.expiryDate}
                        onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                        className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                      />
                    </div>
                  </div>
                  <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <label className="block text-xs sm:text-sm font-semibold text-slate-800">
                      Supporting Document (Private — PDF / JPG / PNG ≤ 2MB)
                    </label>
                    <label className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer max-w-full">
                      <Upload className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {form.documentFileName || "Upload Document"}
                      </span>
                      <input
                        type="file"
                        accept="application/pdf,image/jpeg,image/png"
                        onChange={handleDocUpload}
                        className="sr-only"
                      />
                    </label>
                    {docError && (
                      <p
                        role="alert"
                        className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2"
                      >
                        {docError}
                      </p>
                    )}
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                      Notes
                    </label>
                    <textarea
                      rows={2}
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 resize-none"
                    />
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
                    form="licence-form"
                    disabled={saving}
                    className="px-5 py-3 sm:py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    {saving ? "Saving..." : "Save Licence"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
