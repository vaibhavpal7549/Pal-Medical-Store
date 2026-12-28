import mongoose, { Schema, Model } from "mongoose";

export interface IPageVisit {
  visitorId: string;
  path: string;
  dateKey: string; // YYYY-MM-DD in Asia/Kolkata (IST)
  monthKey: string; // YYYY-MM in Asia/Kolkata (IST)
  visitCount: number;
  lastSeenAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const PageVisitSchema = new Schema<IPageVisit>(
  {
    visitorId: { type: String, required: true, trim: true, maxlength: 100 },
    path: { type: String, required: true, trim: true, maxlength: 200, default: "/" },
    dateKey: { type: String, required: true, index: true },
    monthKey: { type: String, required: true, index: true },
    visitCount: { type: Number, default: 1, min: 1 },
    lastSeenAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true, collection: "pageVisits" }
);

PageVisitSchema.index({ visitorId: 1, dateKey: 1, path: 1 }, { unique: true });

export const PageVisit: Model<IPageVisit> =
  mongoose.models.PageVisit ||
  mongoose.model<IPageVisit>("PageVisit", PageVisitSchema);
