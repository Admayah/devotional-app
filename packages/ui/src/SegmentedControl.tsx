import type { ReactNode } from "react";
import styles from "./SegmentedControl.module.css";

export interface SegmentOption<T extends string = string> {
  value: T;
  label: ReactNode;
}

interface SegmentedControlProps<T extends string = string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  "aria-label": string;
  name?: string;
}

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  "aria-label": ariaLabel,
  name,
}: SegmentedControlProps<T>) {
  const groupName = name ?? ariaLabel.replace(/\s/g, "-").toLowerCase();
  return (
    <div className={styles.root} role="group" aria-label={ariaLabel}>
      {options.map((opt) => (
        <label key={opt.value} className={styles.segment}>
          <input
            type="radio"
            name={groupName}
            value={opt.value}
            checked={value === opt.value}
            onChange={() => onChange(opt.value)}
            className={styles.radio}
          />
          <span className={styles.label}>{opt.label}</span>
        </label>
      ))}
    </div>
  );
}
