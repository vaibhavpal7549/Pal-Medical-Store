import mongoose, { Schema, Model } from "mongoose";

export interface IStoreSettings {
  storeName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  openingHours: string;
  websiteUrl: string;
  licenceHolderName: string;
  whatsappEnabled: boolean;
  homeDeliveryNote: string;
  availabilityNotice: string;
  complianceNotes: string;
  updatedBy?: mongoose.Types.ObjectId | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const StoreSettingsSchema = new Schema<IStoreSettings>(
  {
    storeName: { type: String, required: true, trim: true, maxlength: 160 },
    tagline: { type: String, trim: true, maxlength: 200, default: "Your Health, Our Priority." },
    address: { type: String, required: true, trim: true, maxlength: 500 },
    phone: { type: String, required: true, trim: true, maxlength: 40 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    openingHours: { type: String, required: true, trim: true, maxlength: 160 },
    websiteUrl: { type: String, required: true, trim: true, maxlength: 300 },
    licenceHolderName: { type: String, trim: true, maxlength: 160, default: "" },
    whatsappEnabled: { type: Boolean, default: true },
    homeDeliveryNote: { type: String, trim: true, maxlength: 500, default: "" },
    availabilityNotice: {
      type: String,
      trim: true,
      maxlength: 500,
      default:
        "Medicine availability is subject to confirmation at the store. Please contact Pal Medical Store before visiting.",
    },
    complianceNotes: { type: String, trim: true, maxlength: 1000, default: "" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
  },
  { timestamps: true, collection: "storeSettings" }
);

export const StoreSettings: Model<IStoreSettings> =
  mongoose.models.StoreSettings ||
  mongoose.model<IStoreSettings>("StoreSettings", StoreSettingsSchema);
