import mongoose from "mongoose";
import { AuditLog } from "./models";
import type { SessionPayload } from "./auth";
import { getClientIp } from "./rateLimit";

const REDACTED_KEYS = new Set([
  "password",
  "passwordHash",
  "token",
  "jwt",
  "documentBase64",
  "secret",
]);

function sanitizeMetadata(
  input: Record<string, unknown> | undefined
): Record<string, unknown> {
  if (!input) return {};
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (REDACTED_KEYS.has(key)) {
      out[key] = "[REDACTED]";
    } else if (typeof value === "string" && value.length > 300) {
      out[key] = `${value.slice(0, 300)}...`;
    } else {
      out[key] = value;
    }
  }
  return out;
}

export async function logAuditEvent(params: {
  actor?: SessionPayload | null;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  request?: Request;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const actorId =
      params.actor?.sub && mongoose.Types.ObjectId.isValid(params.actor.sub)
        ? new mongoose.Types.ObjectId(params.actor.sub)
        : null;

    await AuditLog.create({
      actorId,
      actorName: params.actor?.name || "System",
      actorEmail: params.actor?.email || "",
      actorRole: params.actor?.role || "",
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId || "",
      summary: params.summary.slice(0, 500),
      ipAddress: params.request ? getClientIp(params.request) : "internal",
      metadata: sanitizeMetadata(params.metadata),
    });
  } catch (err) {
    // Audit log failure should never crash primary business flow, but always log server-side
    console.error("Failed to write audit log:", err);
  }
}
