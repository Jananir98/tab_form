import { useDerived, useField } from "../react/FormContext";
import { CheckboxInput, NumberInput } from "./controls";

/**
 * Note the isolation: the derived readout subscribes to `derived.estimatedExecutionTime`
 * ONLY. Toggling retry or editing timeout recomputes it; editing workflowName never does,
 * and this number re-renders without touching the rest of the tab.
 */
export function Tab3Actions() {
  const [enabled] = useField<boolean>("actions.retryPolicy.enabled");
  const estimated = useDerived("estimatedExecutionTime");

  return (
    <section className="tab-panel">
      <h2>Actions &amp; Derived Values</h2>

      <CheckboxInput path="actions.retryPolicy.enabled" label="Enable retry policy" />
      {enabled ? <NumberInput path="actions.retryPolicy.maxRetries" label="Max Retries (0–10)" /> : null}

      <NumberInput path="actions.timeoutSeconds" label="Timeout (seconds)" />

      <div className="derived">
        <span className="row-label">Estimated Execution Time (derived)</span>
        <output>{estimated}s</output>
        <p className="hint">
          = timeout × (retries + 1) × priority multiplier. Read-only; recomputed only when
          timeout, retries, or priority change.
        </p>
      </div>
    </section>
  );
}
