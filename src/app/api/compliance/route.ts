import { NextResponse } from "next/server";
import { getCompliancePageData } from "@/lib/publicData";

export async function GET() {
  try {
    const data = await getCompliancePageData();
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/compliance error:", err);
    return NextResponse.json(
      { error: "Unable to load compliance data." },
      { status: 500 }
    );
  }
}
