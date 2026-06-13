import type { ReactNode } from "react";
import { useField, useFormSelector } from "../react/FormContext";
import type { Path } from "../core/path";

/** Error text for a single field — only shows after a validation pass has run. */
export function FieldError({ path }: { path: Path }) {
  const message = useFormSelector(
    (s) => (s.validated ? s.errors.find((e) => e.path === path)?.message ?? null : null),
  );
  if (!message) return null;
  return <div className="field-error">{message}</div>;
}

function Row({ label, htmlFor, children, path }: { label: string; htmlFor?: string; children: ReactNode; path?: Path }) {
  return (
    <label className="row" htmlFor={htmlFor}>
      <span className="row-label">{label}</span>
      {children}
      {path ? <FieldError path={path} /> : null}
    </label>
  );
}

export function TextInput({ path, label, placeholder }: { path: Path; label: string; placeholder?: string }) {
  const [value, setValue] = useField<string>(path);
  return (
    <Row label={label} htmlFor={path} path={path}>
      <input
        id={path}
        type="text"
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
      />
    </Row>
  );
}

export function TimeInput({ path, label }: { path: Path; label: string }) {
  const [value, setValue] = useField<string>(path);
  return (
    <Row label={label} htmlFor={path} path={path}>
      <input id={path} type="time" value={value ?? ""} onChange={(e) => setValue(e.target.value)} />
    </Row>
  );
}

export function NumberInput({ path, label }: { path: Path; label: string }) {
  const [value, setValue] = useField<number | null>(path);
  return (
    <Row label={label} htmlFor={path} path={path}>
      <input
        id={path}
        type="number"
        value={value ?? ""}
        onChange={(e) => setValue(e.target.value === "" ? null : Number(e.target.value))}
      />
    </Row>
  );
}

export function SelectInput<T extends string>({
  path,
  label,
  options,
  onChangeOverride,
}: {
  path: Path;
  label: string;
  options: readonly { value: T; label: string }[];
  /** Lets callers route through a custom action (e.g. setWorkflowType) instead of setField. */
  onChangeOverride?: (value: T) => void;
}) {
  const [value, setValue] = useField<T>(path);
  return (
    <Row label={label} htmlFor={path} path={path}>
      <select
        id={path}
        value={value ?? ""}
        onChange={(e) => (onChangeOverride ?? setValue)(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Row>
  );
}

export function CheckboxInput({ path, label }: { path: Path; label: string }) {
  const [value, setValue] = useField<boolean>(path);
  return (
    <label className="row row-inline" htmlFor={path}>
      <input id={path} type="checkbox" checked={!!value} onChange={(e) => setValue(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
