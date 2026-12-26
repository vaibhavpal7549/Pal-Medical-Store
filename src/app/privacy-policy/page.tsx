import type { Metadata } from "next";
import PublicShell from "@/components/PublicShell";
import { STORE_DEFAULTS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Privacy Policy — Pal Medical Store",
  description: "Privacy Policy for Pal Medical Store website.",
};

export default function PrivacyPolicyPage() {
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
                Privacy Policy
              </h1>
              <p className="text-sm text-surface-500 mt-1">
                {STORE_DEFAULTS.storeName} · Last updated for owner review
              </p>
            </div>

            <div className="space-y-4 text-sm text-surface-700 dark:text-surface-300 leading-relaxed">
              <p>
                Pal Medical Store respects your privacy. This website is an
                informational pharmacy website showcasing store details,
                compliance disclosures, and medicine availability information.
                It does not operate online checkout or collect payment card
                data.
              </p>
              <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
                Information You Choose to Share
              </h2>
              <p>
                When you use the contact form, your name, phone number, and
                message are forwarded directly into WhatsApp on your device so
                you can message Pal Medical Store voluntarily. We do not store
                customer contact form submissions on our public website database.
              </p>
              <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
                Third-Party Services
              </h2>
              <p>
                Embedded components (Google Maps, Elfsight reviews/social feeds,
                WhatsApp, Google/Just Dial review links) are governed by the
                respective privacy policies of those third-party providers.
              </p>
              <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
                Security &amp; Private Compliance Documents
              </h2>
              <p>
                Internal pharmacy licence documents and admin accounts are
                stored privately behind role-based authentication and are never
                exposed publicly.
              </p>
              <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
                Contact
              </h2>
              <p>
                For privacy inquiries, contact {STORE_DEFAULTS.email} or call{" "}
                {STORE_DEFAULTS.phone}.
              </p>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
