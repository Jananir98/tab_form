import type { DerivedValues, FormData, ValidationError } from "./types";
import { HIGH_PRIORITY_TIME_LIMIT } from "./derived";

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * The validation engine. A single pure function: (data, derived) -> errors[].
 *
 * It deliberately runs the WHOLE form in one pass and tags every error with the
 * `tab` it belongs to. That tagging is what lets non-active tabs surface errors
 * in their headers and in the Review summary without each tab validating itself.
 *
 * Covers all three rule classes the spec asks for:
 *   - field-level   (required, min-length, range, format)
 *   - cross-field   (maxRetries required only if retryPolicy.enabled)
 *   - cross-tab     (trigger shape gated by Tab 1's workflowType;
 *                    high-priority execution-time ceiling using a derived value)
 */
export function validateForm(data: FormData, derived: DerivedValues): ValidationError[] {
  const errors: ValidationError[] = [];
  const add = (tab: ValidationError["tab"], path: string, message: string) =>
    errors.push({ tab, path, message });

  // ---- Tab 1: Basic Information ----
  if (data.basic.workflowName.trim().length < 5) {
    add("basic", "basic.workflowName", "Workflow name is required (minimum 5 characters).");
  }

  // ---- Tab 2: Trigger Configuration (conditional on Tab 1) ----
  if (data.basic.workflowType === "scheduled") {
    const s = data.trigger.schedule;
    if (!s) {
      add("trigger", "trigger.schedule", "Schedule configuration is required.");
    } else {
      if (!s.type) add("trigger", "trigger.schedule.type", "Schedule type is required.");
      if (!TIME_RE.test(s.time)) {
        add("trigger", "trigger.schedule.time", "Time must be in HH:mm (24h) format.");
      }
    }
    // cross-tab: incompatible shape must not linger after a type switch
    if (data.trigger.event) {
      add("trigger", "trigger.event", "Event fields must not exist for a scheduled workflow.");
    }
  } else {
    const e = data.trigger.event;
    if (!e) {
      add("trigger", "trigger.event", "Event configuration is required.");
    } else {
      if (!e.source.trim()) add("trigger", "trigger.event.source", "Event source is required.");
      if (!e.severity) add("trigger", "trigger.event.severity", "Event severity is required.");
    }
    if (data.trigger.schedule) {
      add("trigger", "trigger.schedule", "Scheduled fields must not exist for an event-based workflow.");
    }
  }

  // ---- Tab 3: Actions ----
  const rp = data.actions.retryPolicy;
  if (rp.enabled) {
    if (rp.maxRetries == null || Number.isNaN(rp.maxRetries)) {
      add("actions", "actions.retryPolicy.maxRetries", "Max retries is required when retry policy is enabled.");
    } else if (rp.maxRetries < 0) {
      add("actions", "actions.retryPolicy.maxRetries", "Max retries cannot be negative.");
    } else if (rp.maxRetries > 10) {
      add("actions", "actions.retryPolicy.maxRetries", "Max retries cannot exceed 10.");
    }
  }
  if (!(data.actions.timeoutSeconds > 0)) {
    add("actions", "actions.timeoutSeconds", "Timeout must be a positive number of seconds.");
  }

  // cross-tab + derived: high priority workflows must stay under the time ceiling
  if (data.basic.priority === "high" && derived.estimatedExecutionTime > HIGH_PRIORITY_TIME_LIMIT) {
    add(
      "actions",
      "actions.timeoutSeconds",
      `Estimated execution time (${derived.estimatedExecutionTime}s) exceeds the ${HIGH_PRIORITY_TIME_LIMIT}s limit for high-priority workflows.`,
    );
  }

  return errors;
}
