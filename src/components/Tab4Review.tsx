import { useMemo } from "react";
import { useFormSelector, useFormStore } from "../react/FormContext";
import { shallowEqual } from "../core/equality";
import type { TabId, ValidationError } from "../form/types";

const TAB_LABEL: Record<TabId, string> = {
  basic: "Basic Information",
  trigger: "Trigger Configuration",
  actions: "Actions",
  review: "Review",
};

const DATA_TABS: TabId[] = ["basic", "trigger", "actions"];

export function Tab4Review({ onNavigate }: { onNavigate: (tab: TabId) => void }) {
  const store = useFormStore();
  const data = useFormSelector((s) => s.data, shallowEqual);
  const derived = useFormSelector((s) => s.derived, shallowEqual);
  // Select the STABLE errors array (changes only when validation runs), then group
  // it locally. Grouping inside the selector would build new arrays every call and
  // break useSyncExternalStore's snapshot caching → infinite render loop.
  const errors = useFormSelector((s) => s.errors);
  const submitted = useFormSelector((s) => s.submitted);
  const validated = useFormSelector((s) => s.validated);

  const errorsByTab = useMemo(() => {
    const groups: Record<TabId, ValidationError[]> = { basic: [], trigger: [], actions: [], review: [] };
    for (const e of errors) groups[e.tab].push(e);
    return groups;
  }, [errors]);

  const tabsWithErrors = DATA_TABS.filter((t) => errorsByTab[t].length > 0);

  return (
    <section className="tab-panel">
      <h2>Review &amp; Confirmation</h2>

      <h3>Collected configuration</h3>
      <pre className="json">{JSON.stringify({ ...data, _derived: derived }, null, 2)}</pre>

      <h3>Validation</h3>
      {!validated ? (
        <p className="hint">Not validated yet — press Submit to run a full validation pass.</p>
      ) : tabsWithErrors.length === 0 ? (
        <p className="ok">All tabs are valid ✅</p>
      ) : (
        <div className="error-summary">
          {tabsWithErrors.map((t) => (
            <div key={t} className="error-group">
              <button className="link" onClick={() => onNavigate(t)}>
                {TAB_LABEL[t]} ({errorsByTab[t].length}) →
              </button>
              <ul>
                {errorsByTab[t].map((e, i) => (
                  <li key={i}>{e.message}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <div className="actions-bar">
        <button
          className="primary"
          onClick={() => {
            const { ok } = store.submit();
            if (!ok) {
              const first = DATA_TABS.find((t) => store.getState().errors.some((e) => e.tab === t));
              if (first) onNavigate(first);
            }
          }}
        >
          Submit
        </button>
        <button onClick={() => store.reset()}>Reset</button>
        {submitted ? <span className="ok">Submitted successfully 🎉</span> : null}
      </div>
    </section>
  );
}
