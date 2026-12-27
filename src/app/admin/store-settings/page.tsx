"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { STORE_DEFAULTS } from "@/lib/constants";

export default function AdminStoreSettingsPage() {
  const [form, setForm] = useState({
    storeName: STORE_DEFAULTS.storeName as string,
    tagline: STORE_DEFAULTS.tagline as string,
    address: STORE_DEFAULTS.address as string,
    phone: STORE_DEFAULTS.phone as string,
    email: STORE_DEFAULTS.email as string,
    openingHours: STORE_DEFAULTS.openingHours as string,
    websiteUrl: STORE_DEFAULTS.websiteUrl as string,
    licenceHolderName: "",
    whatsappEnabled: true,
    homeDeliveryNote: "",
    availabilityNotice: STORE_DEFAULTS.availabilityNotice as string,
    complianceNotes: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/admin/store-settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j?.settings) setForm(j.settings);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/store-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Save failed");
      setMsg({ type: "ok", text: "Store settings saved successfully." });
    } catch (e) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "Save failed" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title="Store Settings"
      subtitle="Manage official business details displayed on Compliance & QR Code poster"
      allowedRoles={["SUPERADMIN", "CONTENT_MANAGER"]}
    >
      <div className="max-w-3xl w-full space-y-4 sm:space-y-5">
        {msg && (
          <div
            role="alert"
            className={`rounded-xl px-4 py-3 text-xs sm:text-sm border break-words ${
              msg.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {msg.text}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-500 text-center">
            Loading settings...
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-5 text-sm"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div className="min-w-0">
                <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                  Official Store Name *
                </label>
                <input
                  required
                  value={form.storeName}
                  onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                  className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm text-slate-900 bg-white rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                  Tagline
                </label>
                <input
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm text-slate-900 bg-white rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                  Licence Holder Name
                </label>
                <input
                  value={form.licenceHolderName}
                  onChange={(e) =>
                    setForm({ ...form, licenceHolderName: e.target.value })
                  }
                  placeholder="Enter verified licence holder name"
                  className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm text-slate-900 bg-white rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                  Phone *
                </label>
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm text-slate-900 bg-white rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                  Email *
                </label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm text-slate-900 bg-white rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                  Opening Hours *
                </label>
                <input
                  required
                  value={form.openingHours}
                  onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                  className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm text-slate-900 bg-white rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
              <div className="sm:col-span-2 min-w-0">
                <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                  Licensed Premises Address *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm text-slate-900 bg-white rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 resize-y"
                />
              </div>
              <div className="sm:col-span-2 min-w-0">
                <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                  Official Public Website URL *
                </label>
                <input
                  required
                  type="url"
                  value={form.websiteUrl}
                  onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
                  className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm text-slate-900 bg-white rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>
              <div className="sm:col-span-2 min-w-0">
                <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                  Medicine Availability Notice
                </label>
                <textarea
                  rows={3}
                  value={form.availabilityNotice}
                  onChange={(e) =>
                    setForm({ ...form, availabilityNotice: e.target.value })
                  }
                  className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm text-slate-900 bg-white rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 resize-y"
                />
              </div>
              <div className="sm:col-span-2 min-w-0">
                <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1">
                  Compliance Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={form.complianceNotes}
                  onChange={(e) =>
                    setForm({ ...form, complianceNotes: e.target.value })
                  }
                  className="w-full min-w-0 px-3 py-2.5 sm:py-2 text-base sm:text-sm text-slate-900 bg-white rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 resize-y"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-4 h-4 shrink-0" />
                {saving ? "Saving..." : "Save Settings"}
              </button>
            </div>
          </form>
        )}
      </div>
    </AdminShell>
  );
}
