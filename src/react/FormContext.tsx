import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { refEqual, shallowEqual, type EqualityFn } from "../core/equality";
import { getByPath, type Path } from "../core/path";
import { createFormStore, type FormStore } from "../form/formStore";
import type { FormState, TabId } from "../form/types";
import { selectTabStatus, type TabStatus } from "../form/selectors";

const FormStoreContext = createContext<FormStore | null>(null);

export function FormProvider({ children }: { children: ReactNode }) {
  // One store instance per provider, stable across renders.
  const store = useMemo(() => createFormStore(), []);
  return <FormStoreContext.Provider value={store}>{children}</FormStoreContext.Provider>;
}

/** Access the raw store API (actions: setField, setWorkflowType, validate, submit, reset). */
export function useFormStore(): FormStore {
  const store = useContext(FormStoreContext);
  if (!store) throw new Error("useFormStore must be used within <FormProvider>");
  return store;
}

/**
 * Subscribe to a derived slice of state. The component re-renders ONLY when the
 * selected slice changes under `equals`. Built on useSyncExternalStore for
 * tearing-free, concurrent-safe reads.
 *
 * selector/equals are read through refs so a changing selector (e.g. one closing
 * over a `path` prop) always tracks the latest slice without re-subscribing.
 */
export function useFormSelector<R>(
  selector: (state: FormState) => R,
  equals: EqualityFn<R> = refEqual,
): R {
  const store = useFormStore();

  const selectorRef = useRef(selector);
  selectorRef.current = selector;
  const equalsRef = useRef(equals);
  equalsRef.current = equals;

  // Cache the last snapshot so getSnapshot returns a stable ref when unchanged
  // (required by useSyncExternalStore to avoid render loops).
  const cache = useRef<{ has: boolean; value: R }>({ has: false, value: undefined as never });

  const subscribe = useCallback(
    (onChange: () => void) =>
      store.subscribe(
        (s) => selectorRef.current(s),
        onChange,
        (a, b) => equalsRef.current(a as R, b as R),
      ),
    [store],
  );

  const getSnapshot = useCallback(() => {
    const next = selectorRef.current(store.getState());
    if (cache.current.has && equalsRef.current(cache.current.value, next)) {
      return cache.current.value;
    }
    cache.current = { has: true, value: next };
    return next;
  }, [store]);

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Two-way binding for a single field by dot-path. Re-renders only on that field. */
export function useField<T = unknown>(path: Path): [T, (value: T) => void] {
  const store = useFormStore();
  const value = useFormSelector((s) => getByPath(s.data, path) as T);
  const setValue = useCallback((v: T) => store.setField(path, v), [store, path]);
  return [value, setValue];
}

/** A read-only derived value. Re-renders only when the derived value changes. */
export function useDerived<K extends keyof FormState["derived"]>(key: K): FormState["derived"][K] {
  return useFormSelector((s) => s.derived[key]);
}

/** Derived tab awareness: { dirty, valid, hasErrors, errorCount }. */
export function useTabStatus(tab: TabId): TabStatus {
  return useFormSelector((s) => selectTabStatus(s, tab), shallowEqual);
}
