export type WorkflowType = "scheduled" | "event-based";
export type Priority = "low" | "medium" | "high";
export type ScheduleType = "daily" | "weekly" | "monthly";
export type Severity = "info" | "warning" | "critical";

export type TabId = "basic" | "trigger" | "actions" | "review";

export interface FormData {
  basic: {
    workflowName: string;
    workflowType: WorkflowType;
    priority: Priority;
  };
  trigger: {
    // Exactly one of these exists, gated by basic.workflowType.
    schedule?: { type: ScheduleType; time: string };
    event?: { source: string; severity: Severity };
  };
  actions: {
    retryPolicy: { enabled: boolean; maxRetries: number | null };
    timeoutSeconds: number;
  };
}

/** Computed, never directly editable. Derived from FormData. */
export interface DerivedValues {
  estimatedExecutionTime: number; // seconds
}

export interface ValidationError {
  tab: TabId;
  path: string; // dot-path of the offending field
  message: string;
}

/**
 * The complete store state. `data` is the editable truth; everything else is a
 * snapshot/computation kept alongside it so subscribers can read it directly.
 */
export interface FormState {
  data: FormData;
  initialData: FormData; // frozen baseline → powers "is this tab dirty?"
  derived: DerivedValues; // recomputed only when its dependencies move
  errors: ValidationError[]; // result of the last validation pass
  validated: boolean; // has any validation pass run yet?
  submitted: boolean; // did a submit succeed?
}
