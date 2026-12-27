import { z } from "zod";
import {
  ADMIN_ROLES,
  ALLOWED_DOCUMENT_TYPES,
  ALLOWED_PHOTO_TYPES,
  MAX_DOCUMENT_BYTES,
  MAX_PHOTO_BYTES,
} from "./constants";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z.string().min(6, "Password is required").max(200),
});

export const medicineSchema = z.object({
  medicineName: z.string().trim().min(1, "Medicine name is required").max(200),
  brandName: z.string().trim().max(200).optional().default(""),
  genericName: z.string().trim().max(240).optional().default(""),
  manufacturer: z.string().trim().max(200).optional().default(""),
  category: z.string().trim().min(1, "Category is required").max(120).default("Other"),
  composition: z.string().trim().max(400).optional().default(""),
  strength: z.string().trim().max(100).optional().default(""),
  dosageForm: z.string().trim().max(80).optional().default("Tablet"),
  mrp: z
    .union([z.number().min(0).max(1000000), z.null()])
    .optional()
    .default(null),
  mrpVerified: z.boolean().optional().default(false),
  availability: z.enum(["Available", "Out of Stock"]).default("Available"),
  isPublished: z.boolean().optional().default(true),
  isActive: z.boolean().optional().default(true),
  notes: z.string().trim().max(500).optional().default(""),
});

/** Partial patch schema WITHOUT defaults so omitted keys are never wiped out. */
export const medicinePatchSchema = z.object({
  medicineName: z.string().trim().min(1, "Medicine name is required").max(200).optional(),
  brandName: z.string().trim().max(200).optional(),
  genericName: z.string().trim().max(240).optional(),
  manufacturer: z.string().trim().max(200).optional(),
  category: z.string().trim().min(1, "Category is required").max(120).optional(),
  composition: z.string().trim().max(400).optional(),
  strength: z.string().trim().max(100).optional(),
  dosageForm: z.string().trim().max(80).optional(),
  mrp: z.union([z.number().min(0).max(1000000), z.null()]).optional(),
  mrpVerified: z.boolean().optional(),
  availability: z.enum(["Available", "Out of Stock"]).optional(),
  isPublished: z.boolean().optional(),
  isActive: z.boolean().optional(),
  notes: z.string().trim().max(500).optional(),
});

export const pharmacistSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(160),
  registrationNumber: z
    .string()
    .trim()
    .min(2, "Registration number is required")
    .max(100),
  pharmacyCouncil: z
    .string()
    .trim()
    .min(2, "Pharmacy Council name is required")
    .max(200),
  registrationValidUntil: z.string().trim().optional().nullable(),
  qualification: z.string().trim().max(160).optional().default(""),
  bio: z.string().trim().max(1000).optional().default(""),
  photoDataUrl: z.string().optional().default(""),
  isVerified: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  isPrimary: z.boolean().optional().default(false),
});

/** Partial patch schema WITHOUT defaults so omitted keys are never wiped out. */
export const pharmacistPatchSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(160).optional(),
  registrationNumber: z
    .string()
    .trim()
    .min(2, "Registration number is required")
    .max(100)
    .optional(),
  pharmacyCouncil: z
    .string()
    .trim()
    .min(2, "Pharmacy Council name is required")
    .max(200)
    .optional(),
  registrationValidUntil: z.string().trim().optional().nullable(),
  qualification: z.string().trim().max(160).optional(),
  bio: z.string().trim().max(1000).optional(),
  photoDataUrl: z.string().optional(),
  isVerified: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isPrimary: z.boolean().optional(),
});

export const licenceSchema = z.object({
  formType: z.string().trim().min(2, "Licence form type is required").max(160),
  licenceNumber: z.string().trim().min(2, "Licence number is required").max(120),
  licenceHolder: z.string().trim().min(2, "Licence holder name is required").max(160),
  premisesAddress: z
    .string()
    .trim()
    .min(5, "Licensed premises address is required")
    .max(500),
  issuingAuthority: z.string().trim().max(200).optional().default(""),
  issueDate: z.string().trim().optional().nullable(),
  expiryDate: z.string().trim().optional().nullable(),
  isVerified: z.boolean().optional().default(false),
  showOnPublicPage: z.boolean().optional().default(false),
  notes: z.string().trim().max(600).optional().default(""),
  documentFileName: z.string().trim().max(240).optional().default(""),
  documentMimeType: z.string().trim().max(120).optional().default(""),
  documentBase64: z.string().optional(),
});

/** Partial patch schema WITHOUT defaults so omitted keys are never wiped out. */
export const licencePatchSchema = z.object({
  formType: z.string().trim().min(2, "Licence form type is required").max(160).optional(),
  licenceNumber: z.string().trim().min(2, "Licence number is required").max(120).optional(),
  licenceHolder: z.string().trim().min(2, "Licence holder name is required").max(160).optional(),
  premisesAddress: z
    .string()
    .trim()
    .min(5, "Licensed premises address is required")
    .max(500)
    .optional(),
  issuingAuthority: z.string().trim().max(200).optional(),
  issueDate: z.string().trim().optional().nullable(),
  expiryDate: z.string().trim().optional().nullable(),
  isVerified: z.boolean().optional(),
  showOnPublicPage: z.boolean().optional(),
  notes: z.string().trim().max(600).optional(),
  documentFileName: z.string().trim().max(240).optional(),
  documentMimeType: z.string().trim().max(120).optional(),
  documentBase64: z.string().optional(),
});

export const storeSettingsSchema = z.object({
  storeName: z.string().trim().min(2).max(160),
  tagline: z.string().trim().max(200).optional().default("Your Health, Our Priority."),
  address: z.string().trim().min(5).max(500),
  phone: z.string().trim().min(5).max(40),
  email: z.string().trim().email().max(160),
  openingHours: z.string().trim().min(3).max(160),
  websiteUrl: z.string().trim().url("Must be a valid URL").max(300),
  licenceHolderName: z.string().trim().max(160).optional().default(""),
  whatsappEnabled: z.boolean().optional().default(true),
  homeDeliveryNote: z.string().trim().max(500).optional().default(""),
  availabilityNotice: z.string().trim().max(500).optional().default(""),
  complianceNotes: z.string().trim().max(1000).optional().default(""),
});

export const adminUserCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200),
  role: z.enum(ADMIN_ROLES),
  isActive: z.boolean().optional().default(true),
});

export const adminUserUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  role: z.enum(ADMIN_ROLES).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(200).optional(),
});

export function validateDataUrl(
  dataUrl: string,
  allowedMimeTypes: readonly string[],
  maxBytes: number
): { valid: true; mimeType: string } | { valid: false; error: string } {
  if (!dataUrl) return { valid: true, mimeType: "" };
  const match = /^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    return { valid: false, error: "Invalid file encoding." };
  }
  const mimeType = match[1];
  const base64Data = match[2];
  if (!allowedMimeTypes.includes(mimeType)) {
    return {
      valid: false,
      error: `Unsupported file type (${mimeType}). Allowed: ${allowedMimeTypes.join(", ")}.`,
    };
  }
  const approxBytes = Math.ceil((base64Data.length * 3) / 4);
  if (approxBytes > maxBytes) {
    return {
      valid: false,
      error: `File exceeds maximum size of ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }
  return { valid: true, mimeType };
}

export function validatePhotoDataUrl(dataUrl: string) {
  return validateDataUrl(dataUrl, ALLOWED_PHOTO_TYPES, MAX_PHOTO_BYTES);
}

export function validateDocumentBase64(mimeType: string, base64: string) {
  if (!base64) return { valid: true as const };
  if (!(ALLOWED_DOCUMENT_TYPES as readonly string[]).includes(mimeType)) {
    return {
      valid: false as const,
      error: `Unsupported document type. Allowed: ${ALLOWED_DOCUMENT_TYPES.join(", ")}.`,
    };
  }
  const cleaned = base64.replace(/^data:[^;]+;base64,/, "");
  if (!/^[A-Za-z0-9+/=\s]+$/.test(cleaned)) {
    return { valid: false as const, error: "Invalid base64 document data." };
  }
  const approxBytes = Math.ceil((cleaned.replace(/\s+/g, "").length * 3) / 4);
  if (approxBytes > MAX_DOCUMENT_BYTES) {
    return { valid: false as const, error: "Document exceeds maximum size of 2 MB." };
  }
  return { valid: true as const, cleanedBase64: cleaned.replace(/\s+/g, "") };
}

export function parseSafeDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
