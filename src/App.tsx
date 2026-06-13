import { useState } from "react";
import { FormProvider, useFormStore } from "./react/FormContext";
import { TabBar } from "./components/TabBar";
import { Tab1Basic } from "./components/Tab1Basic";
import { Tab2Trigger } from "./components/Tab2Trigger";
import { Tab3Actions } from "./components/Tab3Actions";
import { Tab4Review } from "./components/Tab4Review";
import type { TabId } from "./form/types";

function FormShell() {
  // Active tab is local VIEW state, not form state — it doesn't belong in the store.
  const [active, setActive] = useState<TabId>("basic");
  const store = useFormStore();

  // "Validate on tab switch" (the optional hook from the spec): refresh error
  // badges whenever the user navigates, without validating on every keystroke.
  const go = (tab: TabId) => {
    store.validate();
    setActive(tab);
  };

  return (
    <div className="card">
      <header>
        <h1>Workflow Configuration</h1>
        <p className="subtitle">Custom multi-tab form state — no external state library.</p>
      </header>
      <TabBar active={active} onSelect={go} />
      <main>
        {active === "basic" && <Tab1Basic />}
        {active === "trigger" && <Tab2Trigger />}
        {active === "actions" && <Tab3Actions />}
        {active === "review" && <Tab4Review onNavigate={go} />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <FormProvider>
      <FormShell />
    </FormProvider>
  );
}
