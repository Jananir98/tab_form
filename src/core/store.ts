import { refEqual, type EqualityFn } from "./equality";

/**
 * Generic observable store with **selector-scoped subscriptions**.
 *
 * This is the single source of truth primitive. It knows nothing about forms,
 * React, or validation — it just holds an immutable state value and notifies
 * subscribers when *their selected slice* changes (not on every state write).
 *
 * Notification model: on each committed state change we walk the subscriber set
 * once (O(subscribers)), recompute each subscriber's selected slice, and invoke
 * its callback only when the slice fails its equality check. Combined with the
 * structural sharing in path.ts, a one-field edit notifies only the handful of
 * subscribers whose slice actually moved.
 */

export type Selector<S, R> = (state: S) => R;

interface Subscription<S> {
  select: Selector<S, unknown>;
  equals: EqualityFn<unknown>;
  last: unknown;
  notify: () => void;
}

export interface Store<S> {
  getState: () => S;
  /** Immutable update. `updater` must return a new state (or the same ref for a no-op). */
  setState: (updater: (prev: S) => S) => void;
  /** Subscribe to a derived slice. `notify` fires only when the slice changes. */
  subscribe: <R>(
    select: Selector<S, R>,
    notify: () => void,
    equals?: EqualityFn<R>,
  ) => () => void;
}

export function createStore<S>(initial: S): Store<S> {
  let state = initial;
  const subs = new Set<Subscription<S>>();

  const getState = () => state;

  const setState: Store<S>["setState"] = (updater) => {
    const next = updater(state);
    if (Object.is(next, state)) return; // no-op: skip notification entirely
    state = next;
    // Snapshot first: callbacks may subscribe/unsubscribe during iteration.
    for (const sub of [...subs]) {
      const slice = sub.select(state);
      if (!sub.equals(sub.last, slice)) {
        sub.last = slice;
        sub.notify();
      }
    }
  };

  const subscribe: Store<S>["subscribe"] = (select, notify, equals = refEqual) => {
    const sub: Subscription<S> = {
      select: select as Selector<S, unknown>,
      equals: equals as EqualityFn<unknown>,
      last: select(state),
      notify,
    };
    subs.add(sub);
    return () => subs.delete(sub);
  };

  return { getState, setState, subscribe };
}
