import mongoose, { Schema, Model } from "mongoose";

export interface IStockUpdate {
  updateType: "MANUAL" | "BULK_IMPORT" | "WEEKLY_PUBLISH";
  summary: string;
  totalRecords: number;
  availableCount: number;
  outOfStockCount: number;
  addedCount: number;
  updatedCount: number;
  status: "PUBLISHED" | "DRAFT" | "FAILED";
  publishedAt: Date | null;
  nextDueAt: Date | null;
  fileName: string;
  performedBy?: mongoose.Types.ObjectId | null;
  performedByName: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const StockUpdateSchema = new Schema<IStockUpdate>(
  {
    updateType: {
      type: String,
      enum: ["MANUAL", "BULK_IMPORT", "WEEKLY_PUBLISH"],
      required: true,
    },
    summary: { type: String, required: true, trim: true, maxlength: 500 },
    totalRecords: { type: Number, default: 0, min: 0 },
    availableCount: { type: Number, default: 0, min: 0 },
    outOfStockCount: { type: Number, default: 0, min: 0 },
    addedCount: { type: Number, default: 0, min: 0 },
    updatedCount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["PUBLISHED", "DRAFT", "FAILED"],
      default: "PUBLISHED",
      index: true,
    },
    publishedAt: { type: Date, default: null, index: true },
    nextDueAt: { type: Date, default: null },
    fileName: { type: String, trim: true, maxlength: 260, default: "" },
    performedBy: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
    performedByName: { type: String, trim: true, maxlength: 120, default: "Admin" },
  },
  { timestamps: true, collection: "stockUpdates" }
);

export const StockUpdate: Model<IStockUpdate> =
  mongoose.models.StockUpdate ||
  mongoose.model<IStockUpdate>("StockUpdate", StockUpdateSchema);
