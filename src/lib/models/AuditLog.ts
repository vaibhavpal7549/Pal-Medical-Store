import mongoose, { Schema, Model } from "mongoose";

export interface IAuditLog {
  actorId?: mongoose.Types.ObjectId | null;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  ipAddress: string;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
    actorName: { type: String, default: "System", trim: true, maxlength: 120 },
    actorEmail: { type: String, default: "", trim: true, lowercase: true, maxlength: 160 },
    actorRole: { type: String, default: "", trim: true, maxlength: 40 },
    action: { type: String, required: true, trim: true, maxlength: 100, index: true },
    entityType: { type: String, required: true, trim: true, maxlength: 80, index: true },
    entityId: { type: String, default: "", trim: true, maxlength: 120 },
    summary: { type: String, required: true, trim: true, maxlength: 500 },
    ipAddress: { type: String, default: "unknown", trim: true, maxlength: 80 },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "auditLogs" }
);

AuditLogSchema.index({ createdAt: -1 });

export const AuditLog: Model<IAuditLog> =
  mongoose.models.AuditLog ||
  mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);
