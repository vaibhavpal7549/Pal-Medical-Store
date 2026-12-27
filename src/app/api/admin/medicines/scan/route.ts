import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth";
import { MEDICINE_CATEGORIES, DOSAGE_FORMS } from "@/lib/constants";

const scanRequestSchema = z.object({
  imageDataUrl: z
    .string()
    .min(20)
    .max(6 * 1024 * 1024, "Image exceeds maximum allowed size."),
});

const geminiOutputSchema = z.object({
  medicineName: z.string().optional().default(""),
  brandName: z.string().optional().default(""),
  genericName: z.string().optional().default(""),
  manufacturer: z.string().optional().default(""),
  category: z.string().optional().default("Other"),
  composition: z.string().optional().default(""),
  strength: z.string().optional().default(""),
  dosageForm: z.string().optional().default("Tablet"),
  mrp: z.union([z.number(), z.null()]).optional().default(null),
});

/**
 * Optional server-side Gemini Vision scanner.
 * - If GEMINI_API_KEY is configured, extracts visibly printed text from the medicine pack.
 * - If GEMINI_API_KEY is absent, returns { mode: "client_ocr" } so the browser uses
 *   local tesseract.js OCR with zero API cost.
 */
export async function POST(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "INVENTORY_MANAGER"]);
  if (!auth.ok) return auth.response;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({ mode: "client_ocr" });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = scanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid image payload." },
      { status: 400 }
    );
  }

  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
    parsed.data.imageDataUrl
  );
  if (!match) {
    return NextResponse.json(
      { error: "Unsupported image format. Use JPEG, PNG, or WebP." },
      { status: 400 }
    );
  }

  const mimeType = match[1];
  const base64Data = match[2];

  const prompt = `You are reading text visibly printed on a pharmacy medicine strip/box photo.
Extract ONLY details that are clearly visible in the image. DO NOT guess or fabricate unreadable values (use "" for unreadable strings and null for unreadable mrp). If the image is blurry or unreadable, return "" for text fields and null for mrp.
Return strictly a JSON object with keys:
- medicineName (full product name on pack)
- brandName (short brand name)
- genericName (generic salt name(s), e.g., "Glimepiride + Metformin")
- manufacturer (company name)
- category (choose one of: ${MEDICINE_CATEGORIES.join(", ")})
- composition (composition line if visible)
- strength (e.g., "500 mg", "75 mg/20 mg")
- dosageForm (choose one of: ${DOSAGE_FORMS.join(", ")})
- mrp (number only in INR if printed, else null)`;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64Data } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.error(`Gemini Vision (${model}) HTTP ${res.status}:`, errBody.slice(0, 300));
      return NextResponse.json({ mode: "client_ocr" });
    }

    const json = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const parts = json.candidates?.[0]?.content?.parts || [];
    const textPart = [...parts].reverse().find((p) => typeof p.text === "string" && p.text.trim().length > 0);
    const text = textPart?.text?.trim() || "";
    if (!text) {
      return NextResponse.json({ mode: "client_ocr" });
    }
    const cleanedJson = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    const rawParsed = JSON.parse(cleanedJson);
    const validated = geminiOutputSchema.safeParse(rawParsed);
    if (!validated.success) {
      return NextResponse.json({ mode: "client_ocr" });
    }

    return NextResponse.json({
      mode: "vision_ai",
      model,
      draft: {
        ...validated.data,
        availability: "Available",
      },
    });
  } catch (err) {
    console.error("Vision scan fallback to client OCR:", err);
    return NextResponse.json({ mode: "client_ocr" });
  }
}
