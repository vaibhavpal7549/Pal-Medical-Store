import mongoose, { Schema, Model } from "mongoose";

export interface IComplianceDocument {
  formType: string;
  licenceNumber: string;
  licenceHolder: string;
  premisesAddress: string;
  issuingAuthority: string;
  issueDate: Date | null;
  expiryDate: Date | null;
  isVerified: boolean;
  verifiedAt: Date | null;
  verifiedBy?: mongoose.Types.ObjectId | null;
  showOnPublicPage: boolean;
  notes: string;
  // Private supporting document (NEVER exposed in public APIs!)
  documentFileName: string;
  documentMimeType: string;
  documentBase64: string;
  documentUploadedAt: Date | null;
  updatedBy?: mongoose.Types.ObjectId | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const ComplianceDocumentSchema = new Schema<IComplianceDocument>(
  {
    formType: { type: String, required: true, trim: true, maxlength: 160 },
    licenceNumber: { type: String, required: true, trim: true, maxlength: 120 },
    licenceHolder: { type: String, required: true, trim: true, maxlength: 160 },
    premisesAddress: { type: String, required: true, trim: true, maxlength: 500 },
    issuingAuthority: { type: String, trim: true, maxlength: 200, default: "" },
    issueDate: { type: Date, default: null },
    expiryDate: { type: Date, default: null },
    isVerified: { type: Boolean, default: false, index: true },
    verifiedAt: { type: Date, default: null },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
    showOnPublicPage: { type: Boolean, default: false },
    notes: { type: String, trim: true, maxlength: 600, default: "" },
    // Stored privately; select: false prevents accidental inclusion
    documentFileName: { type: String, trim: true, maxlength: 240, default: "" },
    documentMimeType: { type: String, trim: true, maxlength: 120, default: "" },
    documentBase64: { type: String, default: "", select: false },
    documentUploadedAt: { type: Date, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
  },
  { timestamps: true, collection: "complianceDocuments" }
);

export const ComplianceDocument: Model<IComplianceDocument> =
  mongoose.models.ComplianceDocument ||
  mongoose.model<IComplianceDocument>("ComplianceDocument", ComplianceDocumentSchema);
