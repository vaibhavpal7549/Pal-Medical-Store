export type WeeklyComplianceStatus =
  | "Updated"
  | "Due Soon"
  | "Overdue"
  | "Not Yet Configured";

export interface ComplianceSummary {
  status: WeeklyComplianceStatus;
  lastUpdatedAt: Date | null;
  nextDueAt: Date | null;
  daysSinceUpdate: number | null;
  daysUntilDue: number | null;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Calculates weekly stock compliance status strictly from published stockUpdate timestamps.
 * - No published update yet -> "Not Yet Configured"
 * - <= 5 days since last update -> "Updated"
 * - > 5 and <= 7 days since last update -> "Due Soon"
 * - > 7 days since last update -> "Overdue"
 */
export function calculateWeeklyStockStatus(
  lastPublishedAt: Date | string | null | undefined,
  cadenceDays = 7
): ComplianceSummary {
  if (!lastPublishedAt) {
    return {
      status: "Not Yet Configured",
      lastUpdatedAt: null,
      nextDueAt: null,
      daysSinceUpdate: null,
      daysUntilDue: null,
    };
  }

  const lastDate = new Date(lastPublishedAt);
  if (Number.isNaN(lastDate.getTime())) {
    return {
      status: "Not Yet Configured",
      lastUpdatedAt: null,
      nextDueAt: null,
      daysSinceUpdate: null,
      daysUntilDue: null,
    };
  }

  const now = Date.now();
  const nextDue = new Date(lastDate.getTime() + cadenceDays * MS_PER_DAY);
  const daysSince = Math.max(0, Math.floor((now - lastDate.getTime()) / MS_PER_DAY));
  const daysUntil = Math.ceil((nextDue.getTime() - now) / MS_PER_DAY);

  let status: WeeklyComplianceStatus;
  if (daysUntil < 0) {
    status = "Overdue";
  } else if (daysUntil <= 2) {
    status = "Due Soon";
  } else {
    status = "Updated";
  }

  return {
    status,
    lastUpdatedAt: lastDate,
    nextDueAt: nextDue,
    daysSinceUpdate: daysSince,
    daysUntilDue: daysUntil,
  };
}
