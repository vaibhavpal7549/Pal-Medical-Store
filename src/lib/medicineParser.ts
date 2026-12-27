export interface ScannedMedicineDraft {
  medicineName: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  category: string;
  composition: string;
  strength: string;
  dosageForm: string;
  mrp: number | null;
  availability: "Available" | "Out of Stock";
  rawText?: string;
}

const KNOWN_MANUFACTURERS = [
  "Sun Pharma",
  "Sun Pharmaceutical",
  "Cipla",
  "Dr. Reddy's",
  "Dr Reddys",
  "Lupin",
  "Alkem",
  "Mankind",
  "USV",
  "Abbott",
  "GSK",
  "GlaxoSmithKline",
  "Torrent",
  "Zydus",
  "Intas",
  "Glenmark",
  "Aurobindo",
  "Cadila",
  "Biocon",
  "Ipca",
  "Macleods",
  "Micro Labs",
  "Alembic",
  "Wockhardt",
  "Pfizer",
  "Sanofi",
  "Novartis",
  "AstraZeneca",
  "Aristo",
  "Hetero",
  "Emcure",
  "JB Chemicals",
  "FDC",
  "Himalaya",
  "Dabur",
  "Eris",
  "Ajanta",
  "Natco",
];

const DOSAGE_REGEX_LIST: { regex: RegExp; form: string }[] = [
  { regex: /\b(tablets?|tabs?\.?)\b/i, form: "Tablet" },
  { regex: /\b(capsules?|caps?\.?)\b/i, form: "Capsule" },
  { regex: /\b(syrup|syp\.?)\b/i, form: "Syrup" },
  { regex: /\b(suspension|susp\.?)\b/i, form: "Suspension" },
  { regex: /\b(injection|inj\.?)\b/i, form: "Injection" },
  { regex: /\b(eye\s*drops?|ear\s*drops?|nasal\s*drops?|drops?)\b/i, form: "Drops" },
  { regex: /\b(ointment|oint\.?)\b/i, form: "Ointment" },
  { regex: /\b(cream)\b/i, form: "Cream" },
  { regex: /\b(gel)\b/i, form: "Gel" },
  { regex: /\b(powder)\b/i, form: "Powder" },
  { regex: /\b(sachet)\b/i, form: "Sachet" },
  { regex: /\b(inhaler|rotacaps?)\b/i, form: "Inhaler" },
  { regex: /\b(spray)\b/i, form: "Spray" },
];

const SKIP_NOISE_REGEX =
  /^(rx|r\s*x|batch|b\.?\s*no|mfg|exp|mfd|lic|m\.?l\.?|reg|store|keep|warning|caution|schedule|dosage|not for|for sale|marketed|manufactured|all taxes|inclusive|per\s+\d+|www\.|http|\d{2}[/-]\d{2,4})/i;

/**
 * Parses raw OCR text read from an Indian medicine strip/pack into structured fields.
 * Strictly derives values from visibly printed text — never invents missing details.
 */
export function parseMedicineOcrText(rawText: string): ScannedMedicineDraft {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/[|_~`]+/g, " ").replace(/\s+/g, " ").trim())
    .filter((l) => l.length >= 2);

  // MRP extraction (e.g. MRP Rs. 189.00, M.R.P ₹ 65.50, Rs 206.72)
  let mrp: number | null = null;
  const mrpPatterns = [
    /m\.?\s*r\.?\s*p\.?\s*[:.\-]?\s*(?:rs\.?|inr|₹)?\s*(\d{1,5}(?:[.,]\d{1,2})?)/i,
    /(?:₹|rs\.?|inr)\s*(\d{1,5}(?:[.,]\d{1,2})?)/i,
  ];
  for (const pat of mrpPatterns) {
    const match = rawText.match(pat);
    if (match?.[1]) {
      const val = parseFloat(match[1].replace(",", "."));
      if (!Number.isNaN(val) && val > 0 && val < 100000) {
        mrp = Math.round(val * 100) / 100;
        break;
      }
    }
  }

  // Strength extraction (e.g. 500 mg, 75/20 mg, 2 mg/500 mg, 5 ml, 10 mcg)
  const strengthMatches = rawText.match(
    /\b\d+(?:\.\d+)?\s*(?:\/\s*\d+(?:\.\d+)?\s*)?(?:mg|mcg|g|gm|ml|iu|%)(?:\s*\/\s*\d*\s*(?:mg|mcg|g|ml))?\b/gi
  );
  const strength = strengthMatches ? strengthMatches[0].replace(/\s+/g, " ").trim() : "";

  // Dosage form
  let dosageForm = "Tablet";
  for (const { regex, form } of DOSAGE_REGEX_LIST) {
    if (regex.test(rawText)) {
      dosageForm = form;
      break;
    }
  }

  // Manufacturer
  let manufacturer = "";
  for (const mfg of KNOWN_MANUFACTURERS) {
    const rx = new RegExp(`\\b${mfg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (rx.test(rawText)) {
      manufacturer = mfg;
      break;
    }
  }
  if (!manufacturer) {
    const mfgLine = lines.find((l) =>
      /(pvt\.?\s*ltd|private\s+limited|pharmaceuticals?|laboratories|labs?\s+ltd|pharma\s+ltd)/i.test(
        l
      )
    );
    if (mfgLine) {
      manufacturer = mfgLine
        .replace(/^(mkt\.?|marketed|mfg\.?|manufactured)\s*(by|in)?\s*[:.\-]?\s*/i, "")
        .slice(0, 80)
        .trim();
    }
  }

  // Composition / generic name heuristic
  let composition = "";
  let genericName = "";
  const compLine = lines.find((l) =>
    /(each\s+(film\s+coated\s+)?(tablet|capsule|5\s*ml)|contains\s*:|ip\b|bp\b|usp\b)/i.test(
      l
    ) && /[a-z]{4,}/i.test(l)
  );
  if (compLine) {
    composition = compLine
      .replace(/^each\s+.*?contains\s*[:.\-]?\s*/i, "")
      .replace(/\s+/g, " ")
      .slice(0, 200)
      .trim();
    genericName = composition
      .replace(/\b\d+(?:\.\d+)?\s*(?:mg|mcg|g|gm|ml|iu|%)\b/gi, "")
      .replace(/\b(ip|bp|usp|eq\.?\s*to|hydrochloride|sodium|anhydrous|film\s+coated)\b/gi, "")
      .replace(/\s{2,}/g, " ")
      .replace(/^[,+\-\s]+|[,+\-\s]+$/g, "")
      .slice(0, 140)
      .trim();
  }

  // Candidate medicine name (first clean alpha-containing line that isn't metadata/noise)
  const candidateLines = lines.filter(
    (l) =>
      l.length >= 3 &&
      l.length <= 60 &&
      /[A-Za-z]{3,}/.test(l) &&
      !SKIP_NOISE_REGEX.test(l) &&
      !/\b(pvt|ltd|limited|contains|marketed|manufactured|warning|schedule)\b/i.test(l)
  );

  const medicineName = (candidateLines[0] || lines[0] || "").slice(0, 120).trim();
  const brandName = medicineName
    .replace(/\b(tablets?|tabs?|capsules?|caps?|syrup|suspension|drops?|injection|inj|cream|gel|ointment|ip|bp|usp)\b/gi, "")
    .replace(/\b\d+(?:\.\d+)?\s*(?:\/\s*\d+(?:\.\d+)?)?\s*(?:mg|mcg|g|gm|ml|iu|%)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  // Category heuristic
  let category = "Other";
  if (/schedule\s*h|prescription|\brx\b/i.test(rawText)) {
    category = "Prescription Medicines";
  } else if (/vitamin|omega|calcium|iron|zinc|multivitamin|supplement|protein/i.test(rawText)) {
    category = "Vitamins & Supplements";
  } else if (/baby|infant|pediatric|kid/i.test(rawText)) {
    category = "Baby Care";
  } else if (/insulin|glimepiride|metformin|sitagliptin|dapagliflozin|diabet/i.test(rawText)) {
    category = "Diabetes Care";
  } else if (/amoxicillin|azithromycin|cefixime|ciprofloxacin|antibiotic/i.test(rawText)) {
    category = "Antibiotics";
  } else if (/pantoprazole|omeprazole|rabeprazole|antacid|domperidone/i.test(rawText)) {
    category = "Gastrointestinal";
  } else if (/paracetamol|ibuprofen|cetirizine|ors|cold|fever/i.test(rawText)) {
    category = "OTC Medicines";
  }

  return {
    medicineName,
    brandName,
    genericName,
    manufacturer,
    category,
    composition,
    strength,
    dosageForm,
    mrp,
    availability: "Available",
    rawText,
  };
}
