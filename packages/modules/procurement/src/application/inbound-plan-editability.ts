import type { InboundPlanEditability } from "./create-inbound-plan.types.js";

const THIRTY_MINUTES_MS = 30 * 60 * 1000;

export function calculateInboundPlanEditability(
  createdAtIso: string,
  now: Date,
): InboundPlanEditability {
  const createdAt = new Date(createdAtIso);
  const lockedAt = new Date(createdAt.getTime() + THIRTY_MINUTES_MS);

  return {
    editable: now.getTime() <= lockedAt.getTime(),
    lockedAt: lockedAt.toISOString(),
  };
}
