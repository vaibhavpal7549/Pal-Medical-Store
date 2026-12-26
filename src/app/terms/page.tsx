import type { Metadata } from "next";
import PublicShell from "@/components/PublicShell";
import { STORE_DEFAULTS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Terms & Conditions — Pal Medical Store",
  description: "Terms and Conditions for Pal Medical Store website.",
};

export default function TermsPage() {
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
                Terms &amp; Conditions
              </h1>
              <p className="text-sm text-surface-500 mt-1">
                {STORE_DEFAULTS.storeName} · Owner legal review recommended
              </p>
            </div>

            <div className="space-y-4 text-sm text-surface-700 dark:text-surface-300 leading-relaxed">
              <p>
                By accessing {STORE_DEFAULTS.websiteUrl}, you agree to use the
                website solely for informational purposes regarding{" "}
                {STORE_DEFAULTS.storeName}, located at {STORE_DEFAULTS.address}.
              </p>
              <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
                No Online Sales or Checkout
              </h2>
              <p>
                This website does not conduct online medicine sales, e-commerce
                checkout, or automated prescription fulfillment. All
                prescription medicines (Schedule H, H1, and X) require a valid
                registered medical practitioner&apos;s prescription verified by a
                registered pharmacist before dispensing.
              </p>
              <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
                Inventory Availability &amp; Pricing
              </h2>
              <p>
                {STORE_DEFAULTS.availabilityNotice} Any MRP listed is indicative
                and only shown when marked verified; actual batch MRP at the
                store counter governs the final transaction.
              </p>
              <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
                External Links
              </h2>
              <p>
                Links to Google Maps, WhatsApp, Facebook, Instagram, Just Dial,
                and related pages are provided for convenience. Pal Medical
                Store is not responsible for external websites&apos; content or
                availability.
              </p>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
