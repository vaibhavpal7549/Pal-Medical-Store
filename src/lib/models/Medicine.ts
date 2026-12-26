import mongoose, { Schema, Model } from "mongoose";

export interface IMedicine {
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
  isPublished: boolean;
  isActive: boolean;
  notes: string;
  lastUpdatedAt: Date;
  updatedBy?: mongoose.Types.ObjectId | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const MedicineSchema = new Schema<IMedicine>(
  {
    medicineName: { type: String, required: true, trim: true, maxlength: 200, index: true },
    brandName: { type: String, trim: true, maxlength: 200, default: "", index: true },
    genericName: { type: String, trim: true, maxlength: 240, default: "", index: true },
    manufacturer: { type: String, trim: true, maxlength: 200, default: "", index: true },
    category: { type: String, required: true, trim: true, maxlength: 120, default: "Other", index: true },
    composition: { type: String, trim: true, maxlength: 400, default: "" },
    strength: { type: String, trim: true, maxlength: 100, default: "" },
    dosageForm: { type: String, trim: true, maxlength: 80, default: "Tablet" },
    mrp: { type: Number, min: 0, max: 1000000, default: null },
    mrpVerified: { type: Boolean, default: false },
    availability: {
      type: String,
      enum: ["Available", "Out of Stock"],
      default: "Available",
      index: true,
    },
    isPublished: { type: Boolean, default: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
    notes: { type: String, trim: true, maxlength: 500, default: "" },
    lastUpdatedAt: { type: Date, default: Date.now },
    updatedBy: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
  },
  { timestamps: true, collection: "medicines" }
);

MedicineSchema.index(
  {
    medicineName: "text",
    brandName: "text",
    genericName: "text",
    manufacturer: "text",
  },
  { name: "medicine_search_text" }
);

export const Medicine: Model<IMedicine> =
  mongoose.models.Medicine ||
  mongoose.model<IMedicine>("Medicine", MedicineSchema);
