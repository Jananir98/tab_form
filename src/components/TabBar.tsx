import { useTabStatus } from "../react/FormContext";
import type { TabId } from "../form/types";

const TABS: { id: TabId; label: string }[] = [
  { id: "basic", label: "Basic Information" },
  { id: "trigger", label: "Trigger" },
  { id: "actions", label: "Actions" },
  { id: "review", label: "Review" },
];

/** A single tab button that derives its own error/dirty badge from the store. */
function TabButton({
  tab,
  label,
  step,
  active,
  onClick,
}: {
  tab: TabId;
  label: string;
  step: number;
  active: boolean;
  onClick: () => void;
}) {
  const status = useTabStatus(tab); // re-renders only when THIS tab's status changes
  return (
    <button className={`tab ${active ? "active" : ""} ${status.hasErrors ? "has-error" : ""}`} onClick={onClick}>
      <span className="step-num">{step}</span>
      {label}
      {status.dirty ? <span className="dot" title="unsaved changes" /> : null}
      {status.hasErrors ? <span className="badge">{status.errorCount}</span> : null}
    </button>
  );
}

export function TabBar({ active, onSelect }: { active: TabId; onSelect: (tab: TabId) => void }) {
  return (
    <nav className="tab-bar">
      {TABS.map((t, i) => (
        <TabButton
          key={t.id}
          tab={t.id}
          label={t.label}
          step={i + 1}
          active={active === t.id}
          onClick={() => onSelect(t.id)}
        />
      ))}
    </nav>
  );
}
