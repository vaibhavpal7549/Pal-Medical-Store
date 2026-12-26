import { STORE_DEFAULTS } from "./constants";
import { connectToDatabase, isDatabaseConfigured } from "./db";
import { calculateWeeklyStockStatus, type ComplianceSummary } from "./compliance";
import {
  StoreSettings,
  Medicine,
  Pharmacist,
  ComplianceDocument,
  StockUpdate,
} from "./models";

export interface PublicStoreInfo {
  storeName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  openingHours: string;
  websiteUrl: string;
  licenceHolderName: string;
  availabilityNotice: string;
  complianceNotes: string;
  configured: boolean;
}

export interface PublicPharmacistInfo {
  id: string;
  fullName: string;
  registrationNumber: string;
  pharmacyCouncil: string;
  registrationValidUntil: string | null;
  qualification: string;
  bio: string;
  photoDataUrl: string;
  isVerified: boolean;
  isPrimary: boolean;
}

export interface PublicLicenceInfo {
  id: string;
  formType: string;
  licenceNumber: string;
  licenceHolder: string;
  premisesAddress: string;
  issuingAuthority: string;
  issueDate: string | null;
  expiryDate: string | null;
  verifiedAt: string | null;
}

export interface PublicMedicineRow {
  id: string;
  medicineName: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  category: string;
  composition: string;
  strength: string;
  dosageForm: string;
  mrp: number | null;
  mrpVerified: boolean;
  availability: "Available" | "Out of Stock";
  lastUpdatedAt: string;
}

export interface PublicStockUpdateItem {
  id: string;
  updateType: string;
  summary: string;
  totalRecords: number;
  availableCount: number;
  outOfStockCount: number;
  publishedAt: string;
}

export interface CompliancePageData {
  dbConfigured: boolean;
  store: PublicStoreInfo;
  pharmacists: PublicPharmacistInfo[];
  licences: PublicLicenceInfo[];
  medicines: PublicMedicineRow[];
  totalMedicines: number;
  weeklyCompliance: ComplianceSummary;
  updateHistory: PublicStockUpdateItem[];
}

export async function getPublicStoreSettings(): Promise<PublicStoreInfo> {
  const fallback: PublicStoreInfo = {
    storeName: STORE_DEFAULTS.storeName,
    tagline: STORE_DEFAULTS.tagline,
    address: STORE_DEFAULTS.address,
    phone: STORE_DEFAULTS.phone,
    email: STORE_DEFAULTS.email,
    openingHours: STORE_DEFAULTS.openingHours,
    websiteUrl: STORE_DEFAULTS.websiteUrl,
    licenceHolderName: "",
    availabilityNotice: STORE_DEFAULTS.availabilityNotice,
    complianceNotes: "",
    configured: false,
  };

  if (!isDatabaseConfigured()) return fallback;

  try {
    await connectToDatabase();
    const doc = await StoreSettings.findOne().sort({ updatedAt: -1 }).lean();
    if (!doc) return fallback;
    return {
      storeName: doc.storeName,
      tagline: doc.tagline || STORE_DEFAULTS.tagline,
      address: doc.address,
      phone: doc.phone,
      email: doc.email,
      openingHours: doc.openingHours,
      websiteUrl: doc.websiteUrl,
      licenceHolderName: doc.licenceHolderName || "",
      availabilityNotice:
        doc.availabilityNotice || STORE_DEFAULTS.availabilityNotice,
      complianceNotes: doc.complianceNotes || "",
      configured: true,
    };
  } catch (err) {
    console.error("Failed to fetch public store settings:", err);
    return fallback;
  }
}

export async function getPublicPharmacists(): Promise<{
  dbConfigured: boolean;
  pharmacists: PublicPharmacistInfo[];
}> {
  if (!isDatabaseConfigured()) {
    return { dbConfigured: false, pharmacists: [] };
  }

  try {
    await connectToDatabase();
    const docs = await Pharmacist.find({ isActive: true, isVerified: true })
      .sort({ isPrimary: -1, createdAt: 1 })
      .lean();

    return {
      dbConfigured: true,
      pharmacists: docs.map((d) => ({
        id: String(d._id),
        fullName: d.fullName,
        registrationNumber: d.registrationNumber,
        pharmacyCouncil: d.pharmacyCouncil,
        registrationValidUntil: d.registrationValidUntil
          ? new Date(d.registrationValidUntil).toISOString()
          : null,
        qualification: d.qualification || "",
        bio: d.bio || "",
        photoDataUrl: d.photoDataUrl || "",
        isVerified: Boolean(d.isVerified),
        isPrimary: Boolean(d.isPrimary),
      })),
    };
  } catch (err) {
    console.error("Failed to fetch public pharmacists:", err);
    return { dbConfigured: true, pharmacists: [] };
  }
}

export async function getCompliancePageData(): Promise<CompliancePageData> {
  const store = await getPublicStoreSettings();

  if (!isDatabaseConfigured()) {
    return {
      dbConfigured: false,
      store,
      pharmacists: [],
      licences: [],
      medicines: [],
      totalMedicines: 0,
      weeklyCompliance: calculateWeeklyStockStatus(null),
      updateHistory: [],
    };
  }

  try {
    await connectToDatabase();

    const [
      pharmacistDocs,
      licenceDocs,
      medicineDocs,
      totalMedicines,
      stockUpdateDocs,
    ] = await Promise.all([
      Pharmacist.find({ isActive: true, isVerified: true })
        .sort({ isPrimary: -1, createdAt: 1 })
        .lean(),
      // Only verified & explicitly public licences — NEVER includes documentBase64
      ComplianceDocument.find({ isVerified: true, showOnPublicPage: true })
        .select(
          "formType licenceNumber licenceHolder premisesAddress issuingAuthority issueDate expiryDate verifiedAt"
        )
        .sort({ createdAt: 1 })
        .lean(),
      Medicine.find({ isActive: true, isPublished: true })
        .sort({ lastUpdatedAt: -1 })
        .limit(50)
        .lean(),
      Medicine.countDocuments({ isActive: true, isPublished: true }),
      StockUpdate.find({ status: "PUBLISHED", publishedAt: { $ne: null } })
        .sort({ publishedAt: -1 })
        .limit(12)
        .lean(),
    ]);

    const latestPublished = stockUpdateDocs[0]?.publishedAt ?? null;

    return {
      dbConfigured: true,
      store,
      pharmacists: pharmacistDocs.map((d) => ({
        id: String(d._id),
        fullName: d.fullName,
        registrationNumber: d.registrationNumber,
        pharmacyCouncil: d.pharmacyCouncil,
        registrationValidUntil: d.registrationValidUntil
          ? new Date(d.registrationValidUntil).toISOString()
          : null,
        qualification: d.qualification || "",
        bio: d.bio || "",
        photoDataUrl: d.photoDataUrl || "",
        isVerified: Boolean(d.isVerified),
        isPrimary: Boolean(d.isPrimary),
      })),
      licences: licenceDocs.map((l) => ({
        id: String(l._id),
        formType: l.formType,
        licenceNumber: l.licenceNumber,
        licenceHolder: l.licenceHolder,
        premisesAddress: l.premisesAddress,
        issuingAuthority: l.issuingAuthority || "",
        issueDate: l.issueDate ? new Date(l.issueDate).toISOString() : null,
        expiryDate: l.expiryDate ? new Date(l.expiryDate).toISOString() : null,
        verifiedAt: l.verifiedAt ? new Date(l.verifiedAt).toISOString() : null,
      })),
      medicines: medicineDocs.map((m) => ({
        id: String(m._id),
        medicineName: m.medicineName,
        brandName: m.brandName || "",
        genericName: m.genericName || "",
        manufacturer: m.manufacturer || "",
        category: m.category || "Other",
        composition: m.composition || "",
        strength: m.strength || "",
        dosageForm: m.dosageForm || "",
        mrp: m.mrpVerified ? m.mrp : null,
        mrpVerified: Boolean(m.mrpVerified),
        availability: m.availability,
        lastUpdatedAt: new Date(
          m.lastUpdatedAt || m.updatedAt || Date.now()
        ).toISOString(),
      })),
      totalMedicines,
      weeklyCompliance: calculateWeeklyStockStatus(latestPublished),
      updateHistory: stockUpdateDocs.map((u) => ({
        id: String(u._id),
        updateType: u.updateType,
        summary: u.summary,
        totalRecords: u.totalRecords,
        availableCount: u.availableCount,
        outOfStockCount: u.outOfStockCount,
        publishedAt: u.publishedAt
          ? new Date(u.publishedAt).toISOString()
          : new Date(u.createdAt || Date.now()).toISOString(),
      })),
    };
  } catch (err) {
    console.error("Failed to fetch compliance page data:", err);
    return {
      dbConfigured: true,
      store,
      pharmacists: [],
      licences: [],
      medicines: [],
      totalMedicines: 0,
      weeklyCompliance: calculateWeeklyStockStatus(null),
      updateHistory: [],
    };
  }
}
