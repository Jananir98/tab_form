import { useFormStore } from "../react/FormContext";
import { SelectInput, TextInput } from "./controls";
import type { WorkflowType } from "../form/types";

export function Tab1Basic() {
  const store = useFormStore();
  return (
    <section className="tab-panel">
      <h2>Basic Information</h2>
      <TextInput path="basic.workflowName" label="Workflow Name" placeholder="e.g. Nightly report sync" />
      <SelectInput<WorkflowType>
        path="basic.workflowType"
        label="Workflow Type"
        options={[
          { value: "scheduled", label: "Scheduled" },
          { value: "event-based", label: "Event-based" },
        ]}
        // Routed through the dedicated action so Tab 2 is reset to a compatible shape.
        onChangeOverride={(type) => store.setWorkflowType(type)}
      />
      <SelectInput
        path="basic.priority"
        label="Priority"
        options={[
          { value: "low", label: "Low" },
          { value: "medium", label: "Medium" },
          { value: "high", label: "High" },
        ]}
      />
      <p className="hint">
        Workflow type decides which fields appear in <b>Trigger</b>. Priority feeds the estimated
        execution time and seeds retry defaults in <b>Actions</b>.
      </p>
    </section>
  );
}
