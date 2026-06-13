import type { FormData, FormState } from "./types";
import { computeDerived } from "./derived";

export const initialFormData: FormData = {
  basic: {
    workflowName: "",
    workflowType: "scheduled",
    priority: "medium",
  },
  trigger: {
    // matches the default workflowType ("scheduled")
    schedule: { type: "daily", time: "09:00" },
  },
  actions: {
    retryPolicy: { enabled: false, maxRetries: null },
    timeoutSeconds: 60,
  },
};

export function createInitialState(): FormState {
  const data = initialFormData;
  return {
    data,
    initialData: data, // same frozen ref; structural sharing keeps dirty-checks cheap
    derived: computeDerived(data),
    errors: [],
    validated: false,
    submitted: false,
  };
}
