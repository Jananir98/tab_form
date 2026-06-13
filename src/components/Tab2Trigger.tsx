import { useFormSelector } from "../react/FormContext";
import { SelectInput, TextInput, TimeInput } from "./controls";

/**
 * Tab 2 is fully conditional on Tab 1's workflowType. It subscribes only to that
 * one field; switching it swaps the whole sub-form. Because setWorkflowType resets
 * the trigger shape, the incompatible fields are already gone — nothing to clean up here.
 */
export function Tab2Trigger() {
  const workflowType = useFormSelector((s) => s.data.basic.workflowType);

  return (
    <section className="tab-panel">
      <h2>Trigger Configuration</h2>
      {workflowType === "scheduled" ? (
        <>
          <SelectInput
            path="trigger.schedule.type"
            label="Schedule Type"
            options={[
              { value: "daily", label: "Daily" },
              { value: "weekly", label: "Weekly" },
              { value: "monthly", label: "Monthly" },
            ]}
          />
          <TimeInput path="trigger.schedule.time" label="Time (HH:mm)" />
        </>
      ) : (
        <>
          <TextInput path="trigger.event.source" label="Event Source" placeholder="e.g. orders.created" />
          <SelectInput
            path="trigger.event.severity"
            label="Severity"
            options={[
              { value: "info", label: "Info" },
              { value: "warning", label: "Warning" },
              { value: "critical", label: "Critical" },
            ]}
          />
        </>
      )}
    </section>
  );
}
