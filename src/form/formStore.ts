import { createStore, type Store } from "../core/store";
import { getByPath, setByPath, type Path } from "../core/path";
import type { FormData, FormState, ValidationError, WorkflowType, Priority } from "./types";
import { computeDerived, DERIVED_DEPS } from "./derived";
import { validateForm } from "./validation";
import { createInitialState } from "./initialState";

/** Default retry count seeded by priority (Tab 1 affecting Tab 3 defaults). */
const RETRY_DEFAULT_BY_PRIORITY: Record<Priority, number> = { low: 1, medium: 3, high: 5 };

export interface FormStore extends Store<FormState> {
  /** Generic immutable field write by dot-path. Recomputes derived lazily. */
  setField: (path: Path, value: unknown) => void;
  /** Switch workflow type AND reset Tab 2 to the compatible shape (no orphan fields). */
  setWorkflowType: (type: WorkflowType) => void;
  /** Run the full validation pass and store the result. Returns the errors. */
  validate: () => ValidationError[];
  /** Validate, and only mark submitted when clean. Returns ok + errors. */
  submit: () => { ok: boolean; errors: ValidationError[] };
  reset: () => void;
}

/**
 * Wrap a data change so derived values recompute ONLY when one of their declared
 * dependency paths actually moved. Editing an unrelated field reuses the previous
 * `derived` reference, so subscribers to derived values never re-render.
 */
function commit(prev: FormState, nextData: FormData): FormState {
  if (Object.is(prev.data, nextData)) return prev;
  const depsMoved = DERIVED_DEPS.some(
    (p) => !Object.is(getByPath(prev.data, p), getByPath(nextData, p)),
  );
  return {
    ...prev,
    data: nextData,
    derived: depsMoved ? computeDerived(nextData) : prev.derived,
  };
}

export function createFormStore(): FormStore {
  const store = createStore<FormState>(createInitialState());

  const setField: FormStore["setField"] = (path, value) => {
    store.setState((prev) => {
      let next = setByPath(prev.data, path, value);

      // cross-field side effect: enabling retries seeds a priority-based default
      if (path === "actions.retryPolicy.enabled") {
        if (value === true && next.actions.retryPolicy.maxRetries == null) {
          next = setByPath(next, "actions.retryPolicy.maxRetries", RETRY_DEFAULT_BY_PRIORITY[next.basic.priority]);
        } else if (value === false) {
          next = setByPath(next, "actions.retryPolicy.maxRetries", null);
        }
      }
      return commit(prev, next);
    });
  };

  const setWorkflowType: FormStore["setWorkflowType"] = (type) => {
    store.setState((prev) => {
      if (prev.data.basic.workflowType === type) return prev;
      let next = setByPath(prev.data, "basic.workflowType", type);
      // Reset Tab 2 to the shape that matches the new type — drops incompatible fields.
      const trigger: FormData["trigger"] =
        type === "scheduled"
          ? { schedule: { type: "daily", time: "09:00" } }
          : { event: { source: "", severity: "info" } };
      next = setByPath(next, "trigger", trigger);
      return commit(prev, next);
    });
  };

  const validate: FormStore["validate"] = () => {
    const { data, derived } = store.getState();
    const errors = validateForm(data, derived);
    store.setState((prev) => ({ ...prev, errors, validated: true }));
    return errors;
  };

  const submit: FormStore["submit"] = () => {
    const errors = validate();
    const ok = errors.length === 0;
    store.setState((prev) => ({ ...prev, submitted: ok }));
    return { ok, errors };
  };

  const reset: FormStore["reset"] = () => {
    store.setState(() => createInitialState());
  };

  return { ...store, setField, setWorkflowType, validate, submit, reset };
}
