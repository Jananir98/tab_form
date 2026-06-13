import type { FormData, DerivedValues, Priority } from "./types";

/**
 * Derived-value layer.
 *
 * `estimatedExecutionTime` is a pure function of three upstream inputs spread
 * across two tabs:
 *   - actions.timeoutSeconds          (Tab 3)
 *   - actions.retryPolicy.{enabled,maxRetries} (Tab 3)
 *   - basic.priority                  (Tab 1)  → time multiplier
 *
 * `DERIVED_DEPS` lists exactly those dependency paths. The store uses it to
 * recompute derived values ONLY when one of these paths actually changed —
 * editing workflowName or schedule.time never triggers a recompute.
 */

const PRIORITY_MULTIPLIER: Record<Priority, number> = {
  low: 1,
  medium: 1.5,
  high: 2,
};

/** Upper bound on estimatedExecutionTime for high-priority workflows (cross-tab rule). */
export const HIGH_PRIORITY_TIME_LIMIT = 600;

export const DERIVED_DEPS = [
  "actions.timeoutSeconds",
  "actions.retryPolicy.enabled",
  "actions.retryPolicy.maxRetries",
  "basic.priority",
] as const;

export function computeDerived(data: FormData): DerivedValues {
  const { enabled, maxRetries } = data.actions.retryPolicy;
  const attempts = (enabled ? Math.max(0, maxRetries ?? 0) : 0) + 1; // initial run + retries
  const base = (data.actions.timeoutSeconds || 0) * attempts;
  const estimatedExecutionTime = Math.round(base * PRIORITY_MULTIPLIER[data.basic.priority]);
  return { estimatedExecutionTime };
}
