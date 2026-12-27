"use client";

import { useState, type ChangeEvent } from "react";
import * as XLSX from "xlsx";
import {
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Trash2,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { MEDICINE_CATEGORIES } from "@/lib/constants";

interface ParsedRow {
  rowNum: number;
  medicineName: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  category: string;
  composition: string;
  strength: string;
  dosageForm: string;
  availability: "Available" | "Out of Stock" | "";
  mrp: number | null;
  mrpVerified: boolean | undefined;
  isPublished: boolean | undefined;
  notes: string;
  errors: string[];
}

const NIL_CELLS = new Set(["", "nil", "nill", "null", "n/a", "na", "-", "--", "none"]);

function cleanCell(value: unknown): string {
  const s = String(value ?? "").replace(/\s+/g, " ").trim();
  return NIL_CELLS.has(s.toLowerCase()) ? "" : s;
}

function toOptionalBool(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  const s = cleanCell(value).toLowerCase();
  if (!s) return undefined;
  if (["true", "yes", "1", "y"].includes(s)) return true;
  if (["false", "no", "0", "n"].includes(s)) return false;
  return undefined;
}

function validateRow(row: ParsedRow, allRows: ParsedRow[]): string[] {
  const errs: string[] = [];
  if (!row.medicineName.trim()) errs.push("Missing medicineName");
  if (
    row.availability !== "" &&
    !["Available", "Out of Stock"].includes(row.availability)
  ) {
    errs.push('availability must be "Available", "Out of Stock", or blank (keep existing)');
  }
  if (row.mrp !== null && (Number.isNaN(row.mrp) || row.mrp < 0)) {
    errs.push("Invalid MRP number");
  }
  const key = row.medicineName.replace(/\s+/g, " ").trim().toLowerCase();
  const matches = allRows.filter(
    (r) => r.medicineName.replace(/\s+/g, " ").trim().toLowerCase() === key
  );
  if (key && matches.length > 1) {
    errs.push("Duplicate medicineName in this file");
  }
  return errs;
}

export default function AdminInventoryBulkPage() {
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const revalidate = (nextRows: ParsedRow[]): ParsedRow[] =>
    nextRows.map((r) => ({ ...r, errors: validateRow(r, nextRows) }));

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus(null);

    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
      setStatus({ type: "err", text: "Please upload an .xlsx, .xls, or .csv file." });
      return;
    }

    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: "",
      });

      if (raw.length === 0) {
        setStatus({ type: "err", text: "The uploaded file contains no rows." });
        return;
      }

      const requiredCols = ["medicineName"];
      const cols = Object.keys(raw[0]);
      const missingCols = requiredCols.filter((c) => !cols.includes(c));
      if (missingCols.length > 0) {
        setStatus({
          type: "err",
          text: `Missing required column(s): ${missingCols.join(", ")}. Download the sample template to match column names.`,
        });
        return;
      }

      const parsed: ParsedRow[] = raw.map((rec, idx) => {
        const mrpStr = cleanCell(rec.mrp).replace(/₹|rs\.?|inr|,/gi, "").trim();
        const availRaw = cleanCell(rec.availability).toLowerCase();
        const availability: "Available" | "Out of Stock" | "" =
          availRaw === "out of stock"
            ? "Out of Stock"
            : availRaw === "available"
            ? "Available"
            : "";

        return {
          rowNum: idx + 2,
          medicineName: cleanCell(rec.medicineName),
          brandName: cleanCell(rec.brandName),
          genericName: cleanCell(rec.genericName),
          manufacturer: cleanCell(rec.manufacturer),
          category: cleanCell(rec.category),
          composition: cleanCell(rec.composition),
          strength: cleanCell(rec.strength),
          dosageForm: cleanCell(rec.dosageForm),
          availability,
          mrp: mrpStr === "" ? null : Number(mrpStr),
          mrpVerified: toOptionalBool(rec.mrpVerified),
          isPublished: toOptionalBool(rec.isPublished),
          notes: cleanCell(rec.notes),
          errors: [],
        };
      });

      setFileName(file.name);
      setRows(revalidate(parsed));
    } catch {
      setStatus({ type: "err", text: "Failed to parse spreadsheet. Ensure it is a valid Excel/CSV file." });
    } finally {
      e.target.value = "";
    }
  };

  const updateRowField = <K extends keyof ParsedRow>(
    idx: number,
    key: K,
    value: ParsedRow[K]
  ) => {
    const next = rows.map((r, i) => (i === idx ? { ...r, [key]: value } : r));
    setRows(revalidate(next));
  };

  const removeRow = (idx: number) => {
    setRows(revalidate(rows.filter((_, i) => i !== idx)));
  };

  const invalidCount = rows.filter((r) => r.errors.length > 0).length;

  const handleConfirmImport = async () => {
    if (rows.length === 0 || invalidCount > 0) return;
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/medicines/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: fileName || "bulk-upload.xlsx",
          publishImmediately,
          rows: rows.map((r) => {
            const payload: Record<string, unknown> = {
              medicineName: r.medicineName,
            };
            if (r.brandName) payload.brandName = r.brandName;
            if (r.genericName) payload.genericName = r.genericName;
            if (r.manufacturer) payload.manufacturer = r.manufacturer;
            if (r.category) payload.category = r.category;
            if (r.composition) payload.composition = r.composition;
            if (r.strength) payload.strength = r.strength;
            if (r.dosageForm) payload.dosageForm = r.dosageForm;
            if (r.availability) payload.availability = r.availability;
            if (r.mrp !== null) payload.mrp = r.mrp;
            if (r.mrpVerified !== undefined) payload.mrpVerified = r.mrpVerified;
            if (r.isPublished !== undefined) payload.isPublished = r.isPublished;
            if (r.notes) payload.notes = r.notes;
            return payload;
          }),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Import failed.");

      setStatus({
        type: "ok",
        text: `Import successful (${json.status}): ${json.addedCount} added, ${json.updatedCount} updated. Total published: ${json.totalRecords}.`,
      });
      setRows([]);
      setFileName("");
    } catch (e) {
      setStatus({
        type: "err",
        text: e instanceof Error ? e.message : "Import failed.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell
      title="Excel / CSV Bulk Upload"
      subtitle="Upload, validate, preview, correct invalid rows, and publish verified stock"
      allowedRoles={["SUPERADMIN", "INVENTORY_MANAGER"]}
    >
      <div className="space-y-6">
        {status && (
          <div
            className={`rounded-xl px-4 py-3 text-sm border ${
              status.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {status.text}
          </div>
        )}

        {/* Upload Card */}
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                Step 1: Download Template &amp; Upload File
              </h2>
              <p className="text-xs text-slate-500">
                Incomplete or invalid rows block publication until corrected or
                removed.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                window.location.href = "/api/admin/medicines/template";
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-sm font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download Sample Excel Template
            </button>
          </div>

          <label className="block border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl p-8 text-center cursor-pointer transition-colors bg-slate-50">
            <Upload className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <div className="text-sm font-bold text-slate-800">
              {fileName ? `Loaded: ${fileName}` : "Click to select .xlsx, .xls, or .csv file"}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Required column: medicineName (blank/NIL cells keep existing DB values)
            </div>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        {/* Preview Table */}
        {rows.length > 0 && (
          <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden space-y-4">
            <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="font-bold text-slate-900">
                  Preview: {rows.length} row(s)
                </span>
                {invalidCount > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {invalidCount} invalid — fix before importing
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    All rows valid
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={publishImmediately}
                    onChange={(e) => setPublishImmediately(e.target.checked)}
                  />
                  Publish weekly stock update immediately
                </label>
                <button
                  type="button"
                  disabled={invalidCount > 0 || submitting}
                  onClick={handleConfirmImport}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
                >
                  {submitting ? "Importing..." : "Confirm Import"}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left min-w-[900px]">
                <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Medicine Name *</th>
                    <th className="px-3 py-2">Brand</th>
                    <th className="px-3 py-2">Generic</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">MRP</th>
                    <th className="px-3 py-2">Validation</th>
                    <th className="px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r, idx) => (
                    <tr
                      key={`${r.rowNum}-${idx}`}
                      className={r.errors.length > 0 ? "bg-rose-50/70" : ""}
                    >
                      <td className="px-3 py-2 text-slate-500">{r.rowNum}</td>
                      <td className="px-3 py-2">
                        <input
                          value={r.medicineName}
                          onChange={(e) =>
                            updateRowField(idx, "medicineName", e.target.value)
                          }
                          className="w-40 px-2 py-1 rounded border border-slate-300 bg-white"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          value={r.brandName}
                          onChange={(e) =>
                            updateRowField(idx, "brandName", e.target.value)
                          }
                          className="w-28 px-2 py-1 rounded border border-slate-300 bg-white"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          value={r.genericName}
                          onChange={(e) =>
                            updateRowField(idx, "genericName", e.target.value)
                          }
                          className="w-32 px-2 py-1 rounded border border-slate-300 bg-white"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <select
                          value={r.category}
                          onChange={(e) =>
                            updateRowField(idx, "category", e.target.value)
                          }
                          className="px-2 py-1 rounded border border-slate-300 bg-white"
                        >
                          <option value="">(Keep existing)</option>
                          {MEDICINE_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <select
                          value={r.availability}
                          onChange={(e) =>
                            updateRowField(
                              idx,
                              "availability",
                              e.target.value as "Available" | "Out of Stock" | ""
                            )
                          }
                          className="px-2 py-1 rounded border border-slate-300 bg-white"
                        >
                          <option value="">(Keep existing)</option>
                          <option value="Available">Available</option>
                          <option value="Out of Stock">Out of Stock</option>
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          step="0.01"
                          value={r.mrp ?? ""}
                          onChange={(e) =>
                            updateRowField(
                              idx,
                              "mrp",
                              e.target.value === "" ? null : Number(e.target.value)
                            )
                          }
                          className="w-20 px-2 py-1 rounded border border-slate-300 bg-white"
                        />
                      </td>
                      <td className="px-3 py-2">
                        {r.errors.length > 0 ? (
                          <span className="text-rose-700 font-semibold">
                            {r.errors.join("; ")}
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-semibold">OK</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => removeRow(idx)}
                          className="p-1 text-rose-600 hover:bg-rose-100 rounded cursor-pointer"
                          aria-label="Remove row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
