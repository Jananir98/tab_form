# Advanced Multi-Step / Tabbed Form — Custom State Management

A 4-tab enterprise workflow configuration form with a **hand-built state
management system** — no Redux / Zustand / Jotai / MobX. The store, subscription
engine, validation, and derived-value layers are **framework-agnostic plain
TypeScript**; React is a thin binding on top.

```bash
npm install
npm run dev        # http://localhost:5180
npm run typecheck  # strict tsc, no errors
npm run build      # production build
```

## Architecture at a glance

```
src/
├── core/                  # framework-agnostic, zero React imports
│   ├── path.ts            # immutable deep get/set/delete by dot-path (structural sharing)
│   ├── equality.ts        # refEqual / shallowEqual / deepEqual
│   └── store.ts           # generic observable store with selector-scoped subscriptions
├── form/                  # the domain (still framework-agnostic)
│   ├── types.ts           # FormData, DerivedValues, FormState, ValidationError
│   ├── initialState.ts    # initial data + frozen baseline snapshot
│   ├── derived.ts         # computeDerived + declared dependency paths
│   ├── validation.ts      # one pure validateForm(data, derived) -> errors[]
│   ├── selectors.ts       # tab awareness (dirty/valid/hasErrors), error grouping
│   └── formStore.ts       # domain actions: setField, setWorkflowType, validate, submit
├── react/
│   └── FormContext.tsx    # FormProvider + useFormSelector/useField/useDerived/useTabStatus
└── components/            # the 4 tabs, tab bar, reusable controls
```

**Dependency rule:** `components → react/FormContext → form/* → core/*`. Nothing
in `core/` or `form/` imports React, so the entire engine is portable.

---

## 1. State shape (single source of truth)

```ts
interface FormState {
  data: FormData;          // the editable truth, deeply nested
  initialData: FormData;   // frozen baseline → powers "is this tab dirty?"
  derived: DerivedValues;  // computed; recomputed only when dependencies move
  errors: ValidationError[]; // result of the last validation pass, each tagged with its tab
  validated: boolean;      // has a validation pass run? (gates error display)
  submitted: boolean;      // did a submit succeed?
}
```

One store holds everything for all four tabs. Updates are **immutable**:
`path.ts` clones only the nodes along the changed path and reuses every other
reference (structural sharing). That sharing is the backbone of cheap change
detection.

## 2. Subscription mechanism

`core/store.ts` exposes `subscribe(selector, notify, equals?)`. On each committed
change the store walks subscribers **once**, recomputes each one's slice, and
fires `notify` only when the slice fails its equality check.

React consumers use `useFormSelector(selector, equals?)`, built on
`useSyncExternalStore` (tearing-free, concurrent-safe). Helpers:

- `useField(path)` → `[value, setValue]`, re-renders on that one field only.
- `useDerived(key)` → a read-only derived value, re-renders only when it changes.
- `useTabStatus(tab)` → `{ dirty, valid, hasErrors, errorCount }` (shallow-equal).

```ts
// subscribe to a single nested slice — only this fires when schedule changes
useFormSelector((s) => s.data.trigger.schedule, shallowEqual);
```

Because untouched subtrees keep their reference, editing `workflowName` notifies
**only** subscribers whose slice actually moved — the Actions tab, the derived
readout, and unrelated fields never re-render.

## 3. Tab state awareness (derived, not tracked)

`selectors.ts` computes everything from state — nothing is stored separately:

- **dirty** = `!deepEqual(data[tab], initialData[tab])`
- **errors** = `errors.filter(e => e.tab === tab)` (errors are tagged at creation)
- **hasErrors / errorCount** = from that filtered list
- **valid** = `validated && no errors for tab`

The tab bar badge and the Review summary both read this, so a non-active tab's
errors surface in its header and in the Review list.

## 4. Validation flow

`validateForm(data, derived)` is a single pure pass over the whole form, tagging
each error with its tab. It covers all three rule classes:

| Class | Example |
|---|---|
| field-level | `workflowName` min length 5; `time` must match `HH:mm` |
| cross-field | `maxRetries` required **only if** `retryPolicy.enabled` |
| cross-tab | trigger shape gated by Tab 1's `workflowType`; high-priority `estimatedExecutionTime` ceiling |

**When it runs** (per spec — never on keystroke):
- **On submit** (mandatory): `store.submit()` validates the entire form, stores
  all errors, and only marks `submitted` when clean.
- **On tab switch** (optional hook): `App.go()` calls `store.validate()` so error
  badges refresh as you navigate.

Submission fails if any tab has errors; the Review tab lists them grouped by tab
with a button that jumps to the offending tab, and a failed submit auto-navigates
to the first tab with an error.

## 5. Cross-tab dependencies & derived values

- **Tab 1 → Tab 2:** `workflowType` decides which fields exist.
  `setWorkflowType()` switches the type **and resets `trigger`** to the matching
  shape, so incompatible fields are dropped — no orphan state, validated by the
  cross-tab "must not exist" rules.
- **Tab 1 → Tab 3:** `priority` feeds the derived time and seeds a default
  `maxRetries` when retries are enabled.
- **Derived value:** `estimatedExecutionTime = timeout × (retries + 1) ×
  priorityMultiplier`. `derived.ts` declares its exact dependency paths
  (`DERIVED_DEPS`); `formStore.commit()` recomputes **only** when one of those
  paths changed, otherwise it reuses the previous `derived` reference so no
  subscriber re-renders.
- **No circular updates:** derived values are computed *from* data inside the same
  immutable commit and are never editable, so there is no write-back loop.

## 6. Performance considerations (100+ fields)

- **Structural sharing** → editing one field clones ~3 objects, not the tree.
- **Selector-scoped subscriptions** → one field edit notifies only the subscribers
  whose slice changed; unrelated fields and tabs don't re-render.
- **Lazy derived recompute** → gated by declared dependency paths.
- **Snapshot caching** in `useFormSelector` returns a stable reference when a slice
  is unchanged, preventing `useSyncExternalStore` render loops.
- Validation is a single explicit pass on submit/switch — never per keystroke, so
  typing in one field never re-validates the other 99.

## Try it

1. Leave **Workflow Name** short and hit **Submit** on Review → the Basic tab
   shows a red badge and the error surfaces in the Review summary.
2. Switch **Workflow Type** to *event-based* → the Trigger tab's fields swap and
   the old schedule fields are gone.
3. Set **Priority = high**, enable retries, raise **Timeout** → watch
   *Estimated Execution Time* recompute, then trip the high-priority ceiling on submit.
```
