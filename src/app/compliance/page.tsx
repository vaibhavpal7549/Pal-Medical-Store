import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  Building2,
  UserCheck,
  Pill,
  CalendarClock,
  AlertTriangle,
  FileBadge2,
  ArrowRight,
  CheckCircle2,
  Clock,
  Phone,
  Mail,
  MapPin,
} from "lucide-react";
import PublicShell from "@/components/PublicShell";
import QrCodePoster from "@/components/QrCodePoster";
import { getCompliancePageData } from "@/lib/publicData";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pharmacy Compliance — Pal Medical Store, Jaunpur",
  description:
    "Official pharmacy compliance disclosure for Pal Medical Store, Jaunpur: store information, verified drug licence details, registered pharmacist, medicine availability, weekly stock update status, and QR code.",
};

function formatDate(iso: string | null) {
  if (!iso) return "Pending verification";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Pending verification";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const statusBadgeMap = {
  Updated:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/40",
  "Due Soon":
    "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700/40",
  Overdue:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/40",
  "Not Yet Configured":
    "bg-surface-100 text-surface-700 border-surface-300 dark:bg-surface-800 dark:text-surface-300 dark:border-surface-600",
} as const;

export default async function CompliancePage() {
  const data = await getCompliancePageData();

  return (
    <PublicShell>
      <div
        className="section-padding"
        style={{ background: "var(--section-alt-bg)" }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Header */}
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-brand-700 bg-brand-50 border border-brand-200/80 dark:bg-brand-900/30 dark:text-brand-400 dark:border-brand-800/40 mb-4">
              <ShieldCheck className="w-3.5 h-3.5" />
              Transparency &amp; Compliance
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-surface-900 dark:text-surface-50">
              Pharmacy <span className="gradient-text">Compliance</span>
            </h1>
            <p className="mt-4 text-base sm:text-lg text-surface-700 dark:text-surface-300 leading-relaxed">
              Public regulatory disclosure, verified licence information,
              registered pharmacist profile, and published inventory status for{" "}
              {data.store.storeName}.
            </p>
          </div>

          {/* Regulatory Notice */}
          <div className="rounded-2xl border border-amber-300/70 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700/50 p-4 sm:p-5 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
              <strong>Compliance Notice:</strong> Only verified information
              entered by the store owner appears here. No private licence
              documents are publicly exposed. Please verify applicable UP FSDA
              circulars and Drugs &amp; Cosmetics Rules requirements directly
              with the licensing authority before treating any online disclosure
              as legally complete.
            </div>
          </div>

          {/* A. Store & Drug Licence Information */}
          <section
            id="licence-info"
            className="rounded-2xl border p-6 sm:p-8 shadow-xs space-y-6"
            style={{
              background: "var(--card-bg)",
              borderColor: "var(--card-border)",
            }}
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center border border-brand-100 dark:border-brand-800/40">
                <Building2 className="w-5 h-5 text-brand-600 dark:text-brand-400" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-50">
                  A. Store &amp; Licence Information
                </h2>
                <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-400">
                  Official store details and verified drug licence records
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-surface-50 dark:bg-surface-900/50 border border-surface-200 dark:border-surface-800">
                <div className="text-xs font-semibold uppercase tracking-wider text-surface-500">
                  Official Store Name
                </div>
                <div className="mt-1 font-bold text-surface-900 dark:text-surface-100">
                  {data.store.storeName}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-surface-50 dark:bg-surface-900/50 border border-surface-200 dark:border-surface-800">
                <div className="text-xs font-semibold uppercase tracking-wider text-surface-500">
                  Licence Holder Name
                </div>
                <div className="mt-1 font-bold text-surface-900 dark:text-surface-100">
                  {data.store.licenceHolderName || (
                    <span className="text-amber-700 dark:text-amber-400 font-medium">
                      Not yet entered / pending verification
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-surface-50 dark:bg-surface-900/50 border border-surface-200 dark:border-surface-800 md:col-span-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-surface-500 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  Licensed Premises Address
                </div>
                <div className="mt-1 font-semibold text-surface-900 dark:text-surface-100 break-words">
                  {data.store.address}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-surface-50 dark:bg-surface-900/50 border border-surface-200 dark:border-surface-800">
                <div className="text-xs font-semibold uppercase tracking-wider text-surface-500 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  Contact Phone &amp; Hours
                </div>
                <div className="mt-1 font-semibold text-surface-900 dark:text-surface-100">
                  {data.store.phone} · {data.store.openingHours}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-surface-50 dark:bg-surface-900/50 border border-surface-200 dark:border-surface-800 min-w-0">
                <div className="text-xs font-semibold uppercase tracking-wider text-surface-500 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  Official Email
                </div>
                <div className="mt-1 font-semibold text-surface-900 dark:text-surface-100 break-all">
                  {data.store.email}
                </div>
              </div>
            </div>

            {/* Drug Licences */}
            <div className="pt-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-surface-700 dark:text-surface-300 mb-3 flex items-center gap-2">
                <FileBadge2 className="w-4 h-4 text-brand-600" />
                Verified Drug Licences (Public Disclosure)
              </h3>
              {data.licences.length === 0 ? (
                <div className="rounded-xl border border-dashed border-surface-300 dark:border-surface-700 p-5 text-sm text-surface-600 dark:text-surface-400">
                  <strong>Placeholder:</strong> Verified drug licence numbers
                  and applicable licence forms (e.g., Form 20 / Form 21) have
                  not yet been published. Once entered and verified in the admin
                  panel, they will appear here automatically.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {data.licences.map((lic) => (
                    <div
                      key={lic.id}
                      className="rounded-xl border border-brand-200 dark:border-brand-800/50 bg-brand-50/40 dark:bg-brand-950/20 p-4 space-y-2 text-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-surface-900 dark:text-surface-100">
                          {lic.formType}
                        </div>
                        <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified
                        </span>
                      </div>
                      <div>
                        <span className="text-surface-500">Licence No.:</span>{" "}
                        <strong className="text-surface-900 dark:text-surface-100">
                          {lic.licenceNumber}
                        </strong>
                      </div>
                      <div>
                        <span className="text-surface-500">Licence Holder:</span>{" "}
                        <span className="font-medium">{lic.licenceHolder}</span>
                      </div>
                      {lic.issuingAuthority && (
                        <div>
                          <span className="text-surface-500">Authority:</span>{" "}
                          <span>{lic.issuingAuthority}</span>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-surface-600 dark:text-surface-400">
                        <span>Issued: {formatDate(lic.issueDate)}</span>
                        {lic.expiryDate && (
                          <span>Valid Until: {formatDate(lic.expiryDate)}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* B. Registered Pharmacist Information */}
          <section
            className="rounded-2xl border p-6 sm:p-8 shadow-xs space-y-6"
            style={{
              background: "var(--card-bg)",
              borderColor: "var(--card-border)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center border border-brand-100 dark:border-brand-800/40">
                  <UserCheck className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-50">
                    B. Registered Pharmacist Information
                  </h2>
                  <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-400">
                    Verified pharmacist registration details
                  </p>
                </div>
              </div>
              <Link
                href="/pharmacist"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-400 hover:underline"
              >
                Full Profile
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {data.pharmacists.length === 0 ? (
              <div className="rounded-xl border border-dashed border-surface-300 dark:border-surface-700 p-5 text-sm text-surface-600 dark:text-surface-400">
                <strong>Placeholder:</strong> Registered pharmacist photograph,
                full name, registration number, Pharmacy Council, and validity
                will appear here once entered and verified by the store owner.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.pharmacists.map((ph) => (
                  <div
                    key={ph.id}
                    className="rounded-xl border border-surface-200 dark:border-surface-700 p-4 flex items-center gap-4"
                  >
                    {ph.photoDataUrl ? (
                      <Image
                        src={ph.photoDataUrl}
                        alt={ph.fullName}
                        width={80}
                        height={80}
                        unoptimized
                        className="w-20 h-20 rounded-xl object-cover shrink-0 border border-brand-200"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-surface-100 dark:bg-surface-800 flex items-center justify-center shrink-0 text-xs text-surface-500 text-center p-2">
                        Photo Pending
                      </div>
                    )}
                    <div className="min-w-0 text-sm space-y-1">
                      <div className="font-bold text-base text-surface-900 dark:text-surface-100">
                        {ph.fullName}
                      </div>
                      <div className="text-surface-600 dark:text-surface-300">
                        Reg. No.: <strong>{ph.registrationNumber}</strong>
                      </div>
                      <div className="text-surface-600 dark:text-surface-300">
                        Council: {ph.pharmacyCouncil}
                      </div>
                      {ph.registrationValidUntil && (
                        <div className="text-xs text-surface-500">
                          Valid Until: {formatDate(ph.registrationValidUntil)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* C. Medicine Inventory Disclosure */}
          <section
            className="rounded-2xl border p-6 sm:p-8 shadow-xs space-y-5"
            style={{
              background: "var(--card-bg)",
              borderColor: "var(--card-border)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center border border-brand-100 dark:border-brand-800/40">
                  <Pill className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-50">
                    C. Medicine Inventory Disclosure
                  </h2>
                  <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-400">
                    {data.totalMedicines > 0
                      ? `Showing latest ${data.medicines.length} of ${data.totalMedicines} published records`
                      : "No medicine records published yet"}
                  </p>
                </div>
              </div>
              <Link
                href="/products"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
              >
                Search Full List
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {data.medicines.length === 0 ? (
              <div className="rounded-xl border border-dashed border-surface-300 dark:border-surface-700 p-5 text-sm text-surface-600 dark:text-surface-400">
                <strong>Placeholder:</strong> Live medicine availability records
                (name, brand, generic, manufacturer, status, last updated date)
                will appear here once published from the admin dashboard.
              </div>
            ) : (
              <div className="overflow-x-auto -mx-2 px-2">
                <table className="w-full text-sm text-left min-w-[680px]">
                  <thead>
                    <tr className="border-b border-surface-200 dark:border-surface-700 text-xs uppercase tracking-wider text-surface-500">
                      <th className="py-3 pr-4">Medicine</th>
                      <th className="py-3 pr-4">Brand</th>
                      <th className="py-3 pr-4">Generic</th>
                      <th className="py-3 pr-4">Manufacturer</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3">Last Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-200 dark:divide-surface-800">
                    {data.medicines.map((m) => (
                      <tr key={m.id}>
                        <td className="py-3 pr-4 font-semibold text-surface-900 dark:text-surface-100">
                          {m.medicineName}
                        </td>
                        <td className="py-3 pr-4 text-surface-600 dark:text-surface-300">
                          {m.brandName || "—"}
                        </td>
                        <td className="py-3 pr-4 text-surface-600 dark:text-surface-300">
                          {m.genericName || "—"}
                        </td>
                        <td className="py-3 pr-4 text-surface-600 dark:text-surface-300">
                          {m.manufacturer || "—"}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              m.availability === "Available"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                                : "bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300"
                            }`}
                          >
                            {m.availability}
                          </span>
                        </td>
                        <td className="py-3 text-xs text-surface-500 whitespace-nowrap">
                          {formatDate(m.lastUpdatedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-xs text-surface-500 italic">
              {data.store.availabilityNotice}
            </p>
          </section>

          {/* D. Weekly Stock Update */}
          <section
            className="rounded-2xl border p-6 sm:p-8 shadow-xs space-y-6"
            style={{
              background: "var(--card-bg)",
              borderColor: "var(--card-border)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center border border-brand-100 dark:border-brand-800/40">
                  <CalendarClock className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-50">
                    D. Weekly Stock Update
                  </h2>
                  <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-400">
                    Calculated strictly from published inventory updates
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${
                  statusBadgeMap[data.weeklyCompliance.status]
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {data.weeklyCompliance.status}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-surface-50 dark:bg-surface-900/50 border border-surface-200 dark:border-surface-800">
                <div className="text-xs font-semibold uppercase tracking-wider text-surface-500">
                  Latest Successful Update
                </div>
                <div className="mt-1 font-bold text-surface-900 dark:text-surface-100">
                  {data.weeklyCompliance.lastUpdatedAt
                    ? formatDate(data.weeklyCompliance.lastUpdatedAt.toISOString())
                    : "Not yet published"}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-surface-50 dark:bg-surface-900/50 border border-surface-200 dark:border-surface-800">
                <div className="text-xs font-semibold uppercase tracking-wider text-surface-500">
                  Next Scheduled Update
                </div>
                <div className="mt-1 font-bold text-surface-900 dark:text-surface-100">
                  {data.weeklyCompliance.nextDueAt
                    ? formatDate(data.weeklyCompliance.nextDueAt.toISOString())
                    : "Pending first publication"}
                </div>
              </div>
            </div>

            {data.updateHistory.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-surface-500">
                  Update History
                </h3>
                <div className="divide-y divide-surface-200 dark:divide-surface-800 rounded-xl border border-surface-200 dark:border-surface-800 overflow-hidden">
                  {data.updateHistory.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-sm bg-surface-50/50 dark:bg-surface-900/30"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-surface-900 dark:text-surface-100">
                          {item.summary}
                        </div>
                        <div className="text-xs text-surface-500 mt-0.5">
                          Total: {item.totalRecords} · Available:{" "}
                          {item.availableCount} · Out of Stock:{" "}
                          {item.outOfStockCount}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-surface-600 dark:text-surface-400 whitespace-nowrap">
                        {formatDate(item.publishedAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* E. Website QR Code & Printable Counter Poster */}
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-50">
              E. Website QR Code &amp; Printable Counter Poster
            </h2>
            <QrCodePoster
              url={data.store.websiteUrl}
              storeName={data.store.storeName}
              address={data.store.address}
              phone={data.store.phone}
              openingHours={data.store.openingHours}
            />
          </section>
        </div>
      </div>
    </PublicShell>
  );
}
