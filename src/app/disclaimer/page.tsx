import type { Metadata } from "next";
import PublicShell from "@/components/PublicShell";
import { STORE_DEFAULTS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Disclaimer — Pal Medical Store",
  description: "Medical and regulatory disclaimer for Pal Medical Store.",
};

export default function DisclaimerPage() {
  return (
    <PublicShell>
      <section className="section-padding" style={{ background: "var(--section-alt-bg)" }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className="rounded-2xl border p-6 sm:p-10 space-y-6 shadow-xs"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
          >
            <div>
              <h1 className="text-3xl font-extrabold text-surface-900 dark:text-surface-50">
                Medical &amp; Regulatory Disclaimer
              </h1>
              <p className="text-sm text-surface-500 mt-1">
                {STORE_DEFAULTS.storeName}
              </p>
            </div>

            <div className="space-y-4 text-sm text-surface-700 dark:text-surface-300 leading-relaxed">
              <p>
                Information published on this website is intended strictly for
                general awareness and pharmacy transparency. It is not a
                substitute for professional medical diagnosis, advice, or
                treatment from a qualified physician.
              </p>
              <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
                Medicine Availability
              </h2>
              <p>
                {STORE_DEFAULTS.availabilityNotice} Stock status reflects the
                most recently published update and may change during business
                hours.
              </p>
              <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
                Regulatory Verification
              </h2>
              <p>
                While this platform provides structured fields for drug licence
                details, registered pharmacist credentials, and weekly stock
                update disclosures, the store owner must verify all applicable
                requirements under the Drugs and Cosmetics Act, 1940, Rules,
                1945, and current UP FSDA circulars before asserting legal
                compliance.
              </p>
              <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
                WhatsApp &amp; Inquiry Disclaimer
              </h2>
              <p>
                WhatsApp and telephone inquiries are solely for checking general
                availability and store timings. Prescription-only medicines are
                dispensed strictly against valid prescriptions in accordance
                with applicable Indian pharmacy regulations.
              </p>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
