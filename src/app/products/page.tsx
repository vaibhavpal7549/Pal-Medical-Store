import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, ArrowRight } from "lucide-react";
import PublicShell from "@/components/PublicShell";
import Products from "@/components/Products";
import MedicineCatalogClient from "@/components/MedicineCatalogClient";

export const metadata: Metadata = {
  title: "Medicine Availability & Products — Pal Medical Store, Jaunpur",
  description:
    "Browse healthcare product categories and search live medicine availability at Pal Medical Store, Jaunpur.",
};

export default function ProductsPage() {
  return (
    <PublicShell>
      {/* Enhanced Medicine Availability Search */}
      <section
        className="section-padding"
        style={{ background: "var(--background)" }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-brand-700 bg-brand-50 border border-brand-200/80 dark:bg-brand-900/30 dark:text-brand-400 dark:border-brand-800/40 mb-4">
                Live Inventory Lookup
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-surface-900 dark:text-surface-50">
                Medicine <span className="gradient-text">Availability</span>
              </h1>
              <p className="mt-3 text-base text-surface-700 dark:text-surface-300 leading-relaxed">
                Search by medicine name, brand name, generic salt, or
                manufacturer to check published availability status.
              </p>
            </div>
            <Link
              href="/compliance"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900/20 text-sm font-semibold self-start md:self-auto"
            >
              <ShieldCheck className="w-4 h-4" />
              Compliance Info
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <MedicineCatalogClient />
        </div>
      </section>

      {/* Preserved Product Categories Section */}
      <Products />
    </PublicShell>
  );
}
