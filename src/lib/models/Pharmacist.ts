import mongoose, { Schema, Model } from "mongoose";

export interface IPharmacist {
  fullName: string;
  registrationNumber: string;
  pharmacyCouncil: string;
  registrationValidUntil: Date | null;
  qualification: string;
  bio: string;
  photoDataUrl: string;
  isVerified: boolean;
  isActive: boolean;
  isPrimary: boolean;
  updatedBy?: mongoose.Types.ObjectId | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const PharmacistSchema = new Schema<IPharmacist>(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 160 },
    registrationNumber: { type: String, required: true, trim: true, maxlength: 100 },
    pharmacyCouncil: { type: String, required: true, trim: true, maxlength: 200 },
    registrationValidUntil: { type: Date, default: null },
    qualification: { type: String, trim: true, maxlength: 160, default: "" },
    bio: { type: String, trim: true, maxlength: 1000, default: "" },
    photoDataUrl: { type: String, default: "" },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    isPrimary: { type: Boolean, default: false },
    updatedBy: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
  },
  { timestamps: true, collection: "pharmacists" }
);

export const Pharmacist: Model<IPharmacist> =
  mongoose.models.Pharmacist ||
  mongoose.model<IPharmacist>("Pharmacist", PharmacistSchema);
