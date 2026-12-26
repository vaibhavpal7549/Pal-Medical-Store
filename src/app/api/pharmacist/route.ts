import { NextResponse } from "next/server";
import { getPublicPharmacists } from "@/lib/publicData";

export async function GET() {
  try {
    const data = await getPublicPharmacists();
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/pharmacist error:", err);
    return NextResponse.json(
      { error: "Unable to load pharmacist details." },
      { status: 500 }
    );
  }
}
