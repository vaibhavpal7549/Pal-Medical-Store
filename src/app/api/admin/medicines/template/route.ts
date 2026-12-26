import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { requireApiAuth } from "@/lib/auth";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "INVENTORY_MANAGER"]);
  if (!auth.ok) return auth.response;

  const sampleRows = [
    {
      medicineName: "REPLACE WITH ACTUAL MEDICINE NAME",
      brandName: "Example Brand",
      genericName: "Example Generic Name",
      manufacturer: "Example Manufacturer",
      category: "Prescription Medicines",
      composition: "Active ingredient composition",
      strength: "500 mg",
      dosageForm: "Tablet",
      availability: "Available",
      mrp: "",
      mrpVerified: "FALSE",
      isPublished: "FALSE",
      notes: "Delete this sample row before importing",
    },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  ws["!cols"] = [
    { wch: 34 },
    { wch: 20 },
    { wch: 26 },
    { wch: 24 },
    { wch: 24 },
    { wch: 30 },
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 10 },
    { wch: 12 },
    { wch: 12 },
    { wch: 36 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, "Medicines");

  const instructions = [
    ["Column", "Required", "Allowed Values / Notes"],
    ["medicineName", "Yes", "Official name of the medicine"],
    ["brandName", "No", "Commercial brand name"],
    ["genericName", "No", "Generic / INN salt name"],
    ["manufacturer", "No", "Pharmaceutical manufacturer"],
    ["category", "Yes", "e.g., Prescription Medicines, OTC Medicines, Vitamins & Supplements, Baby Care, etc."],
    ["composition", "No", "Full composition"],
    ["strength", "No", "e.g., 500 mg, 5 ml"],
    ["dosageForm", "No", "Tablet, Capsule, Syrup, Injection, Drops, Ointment, Cream, etc."],
    ["availability", "Yes", "Exact value: Available or Out of Stock"],
    ["mrp", "No", "Numeric MRP in INR (leave blank if unverified)"],
    ["mrpVerified", "No", "TRUE or FALSE (public site shows MRP only when TRUE)"],
    ["isPublished", "No", "TRUE or FALSE (controls public visibility)"],
    ["notes", "No", "Internal notes"],
  ];
  const wsHelp = XLSX.utils.aoa_to_sheet(instructions);
  wsHelp["!cols"] = [{ wch: 18 }, { wch: 10 }, { wch: 64 }];
  XLSX.utils.book_append_sheet(wb, wsHelp, "Instructions");

  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":
        'attachment; filename="pal-medical-store-medicine-template.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
