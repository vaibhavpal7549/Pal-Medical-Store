"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Search,
  Pill,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Phone,
  Database,
} from "lucide-react";
import { MEDICINE_CATEGORIES, STORE_DEFAULTS } from "@/lib/constants";
import type { PublicMedicineRow } from "@/lib/publicData";

interface MedicineApiResponse {
  dbConfigured: boolean;
  items: PublicMedicineRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  categories: string[];
  weeklyCompliance: {
    status: string;
    lastUpdatedAt: string | null;
    nextDueAt: string | null;
  };
  notice: string;
}

export default function MedicineCatalogClient() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<MedicineApiResponse | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const fetchMedicines = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "12",
      });
      if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
      if (category !== "all") params.set("category", category);
      if (availability !== "all") params.set("availability", availability);

      const res = await fetch(`/api/medicines?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to fetch medicines.");
      const json = (await res.json()) as MedicineApiResponse;
      setData(json);
    } catch {
      setError("Unable to load medicine availability right now. Please contact the store directly.");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedQuery, category, availability]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchMedicines();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchMedicines]);

  const categoryOptions = Array.from(
    new Set([...MEDICINE_CATEGORIES, ...(data?.categories || [])])
  );

  return (
    <div className="space-y-6">
      {/* Availability Notice Banner */}
      <div className="rounded-2xl border border-amber-300/70 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700/50 p-4 sm:p-5 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
          <strong>Important Notice:</strong>{" "}
          {data?.notice || STORE_DEFAULTS.availabilityNotice} No online ordering
          or checkout is provided on this website.
        </div>
      </div>

      {/* Filters Bar */}
      <div
        className="rounded-2xl border p-4 sm:p-5 shadow-xs space-y-4"
        style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search medicine name, brand, generic, or manufacturer..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-surface-300 dark:border-surface-700 bg-surface-50 dark:bg-surface-900/60 text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
              aria-label="Search medicines"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-surface-300 dark:border-surface-700 bg-surface-50 dark:bg-surface-900/60 text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
            >
              <option value="all">All Categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={availability}
              onChange={(e) => {
                setAvailability(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by availability"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-surface-300 dark:border-surface-700 bg-surface-50 dark:bg-surface-900/60 text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
            >
              <option value="all">All Statuses</option>
              <option value="Available">Available</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
        </div>

        {/* Status Meta Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-surface-600 dark:text-surface-400">
          <span>
            {data
              ? `Showing ${data.items.length} of ${data.total} published record${data.total === 1 ? "" : "s"}`
              : "Checking published inventory..."}
          </span>
          {data?.weeklyCompliance?.lastUpdatedAt ? (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-brand-600" />
              Last weekly update:{" "}
              <strong>
                {new Date(data.weeklyCompliance.lastUpdatedAt).toLocaleDateString(
                  "en-IN",
                  { day: "2-digit", month: "short", year: "numeric" }
                )}
              </strong>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              Weekly stock update: <strong>Not Yet Configured</strong>
            </span>
          )}
        </div>
      </div>

      {/* Results Area */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 rounded-2xl border animate-pulse"
              style={{
                background: "var(--card-bg)",
                borderColor: "var(--card-border)",
              }}
            />
          ))}
        </div>
      ) : error ? (
        <div
          className="rounded-2xl border p-8 text-center"
          style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
        >
          <p className="text-sm text-rose-600 dark:text-rose-400 font-medium">{error}</p>
        </div>
      ) : !data?.dbConfigured ? (
        <div
          className="rounded-2xl border p-8 sm:p-12 text-center space-y-3"
          style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
        >
          <Database className="w-10 h-10 text-brand-600 mx-auto" />
          <h3 className="text-lg font-bold text-surface-900 dark:text-surface-50">
            Live Inventory Database Not Yet Connected
          </h3>
          <p className="text-sm text-surface-600 dark:text-surface-300 max-w-xl mx-auto">
            To avoid displaying fabricated stock information, no placeholder
            medicines are shown here. Once MongoDB Atlas is connected and verified
            stock records are published via the admin panel, they will appear
            automatically.
          </p>
          <a
            href={`tel:${STORE_DEFAULTS.phoneRaw}`}
            className="inline-flex items-center gap-2 mt-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
          >
            <Phone className="w-4 h-4" />
            Call {STORE_DEFAULTS.phone} to Confirm Stock
          </a>
        </div>
      ) : data.items.length === 0 ? (
        <div
          className="rounded-2xl border p-8 sm:p-12 text-center space-y-3"
          style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
        >
          <Pill className="w-10 h-10 text-surface-400 mx-auto" />
          <h3 className="text-lg font-bold text-surface-900 dark:text-surface-50">
            No Matching Published Medicines Found
          </h3>
          <p className="text-sm text-surface-600 dark:text-surface-300 max-w-lg mx-auto">
            {debouncedQuery || category !== "all" || availability !== "all"
              ? "Try adjusting your search query or filters, or call Pal Medical Store directly to check availability."
              : "No medicines have been published yet. Please check back after the store publishes its verified inventory list."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {data.items.map((med) => (
            <div
              key={med.id}
              className="rounded-2xl border p-5 flex flex-col justify-between gap-4 card-hover"
              style={{
                background: "var(--card-bg)",
                borderColor: "var(--card-border)",
              }}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-base text-surface-900 dark:text-surface-50 break-words">
                      {med.medicineName}
                    </h3>
                    {med.brandName && (
                      <p className="text-xs font-medium text-brand-700 dark:text-brand-400 mt-0.5">
                        Brand: {med.brandName}
                      </p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                      med.availability === "Available"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/40"
                        : "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/40"
                    }`}
                  >
                    {med.availability === "Available" ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5" />
                    )}
                    {med.availability}
                  </span>
                </div>

                <dl className="text-xs space-y-1.5 text-surface-600 dark:text-surface-300 pt-1">
                  {med.genericName && (
                    <div className="flex gap-1.5">
                      <dt className="font-semibold text-surface-800 dark:text-surface-200 shrink-0">
                        Generic:
                      </dt>
                      <dd className="break-words">{med.genericName}</dd>
                    </div>
                  )}
                  {med.manufacturer && (
                    <div className="flex gap-1.5">
                      <dt className="font-semibold text-surface-800 dark:text-surface-200 shrink-0">
                        Manufacturer:
                      </dt>
                      <dd className="break-words">{med.manufacturer}</dd>
                    </div>
                  )}
                  {med.composition && (
                    <div className="flex gap-1.5">
                      <dt className="font-semibold text-surface-800 dark:text-surface-200 shrink-0">
                        Composition:
                      </dt>
                      <dd className="break-words">{med.composition}</dd>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5">
                    {med.strength && (
                      <span>
                        <strong className="text-surface-800 dark:text-surface-200">
                          Strength:
                        </strong>{" "}
                        {med.strength}
                      </span>
                    )}
                    {med.dosageForm && (
                      <span>
                        <strong className="text-surface-800 dark:text-surface-200">
                          Form:
                        </strong>{" "}
                        {med.dosageForm}
                      </span>
                    )}
                  </div>
                </dl>
              </div>

              <div
                className="pt-3 border-t flex items-center justify-between gap-2 text-xs"
                style={{ borderColor: "var(--card-border)" }}
              >
                <span className="px-2 py-0.5 rounded-md bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 font-medium truncate">
                  {med.category}
                </span>
                <div className="text-right shrink-0">
                  {med.mrpVerified && med.mrp !== null && (
                    <div className="font-bold text-surface-900 dark:text-surface-100">
                      MRP: ₹{med.mrp.toFixed(2)}
                    </div>
                  )}
                  <div className="text-[11px] text-surface-500">
                    Updated:{" "}
                    {new Date(med.lastUpdatedAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border text-sm font-semibold disabled:opacity-40 cursor-pointer"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
          >
            <ChevronLeft className="w-4 h-4" />
            Prev
          </button>
          <span className="text-sm font-semibold text-surface-700 dark:text-surface-200">
            Page {data.page} of {data.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= data.totalPages}
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border text-sm font-semibold disabled:opacity-40 cursor-pointer"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
