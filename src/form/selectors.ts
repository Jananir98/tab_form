import { deepEqual } from "../core/equality";
import type { FormState, TabId, ValidationError } from "./types";

/**
 * Tab awareness is DERIVED from state, never tracked separately.
 *   - dirty       : this tab's data differs from the initial snapshot
 *   - errors      : validation errors tagged with this tab
 *   - hasErrors   : there is at least one such error
 *   - valid       : a validation pass has run and produced no errors for this tab
 *
 * The "review" tab owns no data, so it is never dirty and aggregates nothing of
 * its own — it reads the whole `errors` array instead (see selectAllErrors).
 */

const TAB_DATA_KEY: Record<Exclude<TabId, "review">, keyof FormState["data"]> = {
  basic: "basic",
  trigger: "trigger",
  actions: "actions",
};

export interface TabStatus {
  dirty: boolean;
  valid: boolean;
  hasErrors: boolean;
  errorCount: number;
}

export function selectTabErrors(state: FormState, tab: TabId): ValidationError[] {
  return state.errors.filter((e) => e.tab === tab);
}

export function selectAllErrors(state: FormState): ValidationError[] {
  return state.errors;
}

export function selectTabStatus(state: FormState, tab: TabId): TabStatus {
  const tabErrors = state.errors.filter((e) => e.tab === tab);
  const dirty =
    tab !== "review" &&
    !deepEqual(state.data[TAB_DATA_KEY[tab]], state.initialData[TAB_DATA_KEY[tab]]);
  return {
    dirty,
    hasErrors: tabErrors.length > 0,
    errorCount: tabErrors.length,
    valid: state.validated && tabErrors.length === 0,
  };
}

/** Group errors by tab for the Review summary. */
export function selectErrorsByTab(state: FormState): Record<TabId, ValidationError[]> {
  const groups: Record<TabId, ValidationError[]> = {
    basic: [],
    trigger: [],
    actions: [],
    review: [],
  };
  for (const e of state.errors) groups[e.tab].push(e);
  return groups;
}
