import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  UserCheck,
  ShieldCheck,
  Award,
  Calendar,
  ArrowLeft,
  AlertTriangle,
} from "lucide-react";
import PublicShell from "@/components/PublicShell";
import { getPublicPharmacists } from "@/lib/publicData";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Registered Pharmacist — Pal Medical Store, Jaunpur",
  description:
    "View verified registered pharmacist profile, registration number, Pharmacy Council details, and validity status for Pal Medical Store, Jaunpur.",
};

function formatDate(iso: string | null) {
  if (!iso) return "Not specified";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Not specified";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function PharmacistPage() {
  const { pharmacists } = await getPublicPharmacists();

  return (
    <PublicShell>
      <section
        className="section-padding"
        style={{ background: "var(--section-alt-bg)" }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-brand-700 bg-brand-50 border border-brand-200/80 dark:bg-brand-900/30 dark:text-brand-400 dark:border-brand-800/40 mb-4">
              <UserCheck className="w-3.5 h-3.5" />
              Qualified Supervision
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-surface-900 dark:text-surface-50">
              Registered <span className="gradient-text">Pharmacist</span>
            </h1>
            <p className="mt-4 text-base sm:text-lg text-surface-700 dark:text-surface-300">
              Verified details of the registered pharmacist supervising
              dispensing at Pal Medical Store, Jaunpur.
            </p>
          </div>

          {pharmacists.length === 0 ? (
            <div
              className="rounded-2xl border p-8 sm:p-12 text-center space-y-4"
              style={{
                background: "var(--card-bg)",
                borderColor: "var(--card-border)",
              }}
            >
              <div className="w-24 h-24 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 flex items-center justify-center">
                <AlertTriangle className="w-10 h-10 text-amber-600 dark:text-amber-400" />
              </div>
              <h2 className="text-xl font-bold text-surface-900 dark:text-surface-50">
                Verified Pharmacist Profile Pending Publication
              </h2>
              <p className="text-sm text-surface-600 dark:text-surface-300 max-w-xl mx-auto leading-relaxed">
                To maintain regulatory integrity, no stock photographs or
                placeholder registration numbers are displayed. Once the store
                owner uploads the actual pharmacist photograph and verifies
                their State Pharmacy Council registration inside the admin
                panel, the profile will appear here automatically.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link
                  href="/compliance"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  View Pharmacy Compliance
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-surface-300 dark:border-surface-600 text-sm font-semibold"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Home
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {pharmacists.map((ph) => (
                <div
                  key={ph.id}
                  className="rounded-2xl border p-6 sm:p-8 shadow-sm flex flex-col md:flex-row gap-6 sm:gap-8 items-center md:items-start"
                  style={{
                    background: "var(--card-bg)",
                    borderColor: "var(--card-border)",
                  }}
                >
                  <div className="shrink-0">
                    {ph.photoDataUrl ? (
                      <Image
                        src={ph.photoDataUrl}
                        alt={ph.fullName}
                        width={176}
                        height={176}
                        unoptimized
                        className="w-40 h-40 sm:w-44 sm:h-44 rounded-2xl object-cover border-2 border-brand-200 dark:border-brand-800 shadow-md"
                      />
                    ) : (
                      <div className="w-40 h-40 sm:w-44 sm:h-44 rounded-2xl bg-surface-100 dark:bg-surface-800 border-2 border-dashed border-surface-300 dark:border-surface-600 flex items-center justify-center text-center p-4 text-xs font-medium text-surface-500">
                        Actual Pharmacist Photograph Pending Upload
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-4 text-center md:text-left">
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/40">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verified Active
                      </span>
                      {ph.isPrimary && (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-brand-50 text-brand-700 border border-brand-200 dark:bg-brand-900/30 dark:text-brand-400">
                          Primary Registered Pharmacist
                        </span>
                      )}
                    </div>

                    <div>
                      <h2 className="text-2xl sm:text-3xl font-extrabold text-surface-900 dark:text-surface-50">
                        {ph.fullName}
                      </h2>
                      {ph.qualification && (
                        <p className="text-sm font-semibold text-brand-700 dark:text-brand-400 mt-1">
                          {ph.qualification}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-left">
                      <div className="p-3.5 rounded-xl bg-surface-50 dark:bg-surface-900/50 border border-surface-200 dark:border-surface-800">
                        <div className="text-xs font-semibold text-surface-500 uppercase flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5" />
                          Registration Number
                        </div>
                        <div className="mt-1 font-bold text-surface-900 dark:text-surface-100">
                          {ph.registrationNumber}
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-surface-50 dark:bg-surface-900/50 border border-surface-200 dark:border-surface-800">
                        <div className="text-xs font-semibold text-surface-500 uppercase">
                          Pharmacy Council
                        </div>
                        <div className="mt-1 font-bold text-surface-900 dark:text-surface-100">
                          {ph.pharmacyCouncil}
                        </div>
                      </div>

                      {ph.registrationValidUntil && (
                        <div className="p-3.5 rounded-xl bg-surface-50 dark:bg-surface-900/50 border border-surface-200 dark:border-surface-800 sm:col-span-2">
                          <div className="text-xs font-semibold text-surface-500 uppercase flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            Registration Validity
                          </div>
                          <div className="mt-1 font-bold text-surface-900 dark:text-surface-100">
                            Valid until {formatDate(ph.registrationValidUntil)}
                          </div>
                        </div>
                      )}
                    </div>

                    {ph.bio && (
                      <p className="text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
                        {ph.bio}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicShell>
  );
}
