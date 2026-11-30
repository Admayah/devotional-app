import type { InputHTMLAttributes } from "react";
import styles from "./Toggle.module.css";

interface ToggleProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "role"> {
  label: string;
  hideLabel?: boolean;
}

/** 52×32 track, 24px knob; Terracotta when on, Sand when off (§6.2 #10). */
export function Toggle({ label, hideLabel = false, id, ...props }: ToggleProps) {
  const inputId = id ?? `toggle-${Math.random().toString(36).slice(2)}`;
  return (
    <label className={styles.root} htmlFor={inputId}>
      <input
        {...props}
        id={inputId}
        type="checkbox"
        role="switch"
        className={styles.input}
        aria-label={hideLabel ? label : undefined}
      />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.knob} />
      </span>
      {!hideLabel && <span className={styles.label}>{label}</span>}
    </label>
  );
}
