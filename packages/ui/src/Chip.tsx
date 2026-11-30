import type { ReactNode } from "react";
import styles from "./Chip.module.css";

interface ChipProps {
  children: ReactNode;
  onRemove?: () => void;
  variant?: "default" | "active";
}

export function Chip({ children, onRemove, variant = "default" }: ChipProps) {
  return (
    <span className={[styles.chip, styles[variant]].join(" ")}>
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className={styles.remove}
          aria-label="Remove"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </span>
  );
}
