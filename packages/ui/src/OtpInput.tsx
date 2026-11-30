import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import styles from "./OtpInput.module.css";

export type OtpInputState = "idle" | "verifying" | "success" | "error" | "expired" | "locked";

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  state?: OtpInputState;
  disabled?: boolean;
}

export function OtpInput({
  value,
  onChange,
  length = 6,
  state = "idle",
  disabled = false,
}: OtpInputProps) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const digits = value.split("").concat(Array(length).fill("")).slice(0, length);

  function focus(index: number) {
    inputsRef.current[index]?.focus();
  }

  function handleChange(index: number, char: string) {
    const digit = char.replace(/\D/g, "").slice(-1);
    const next = digits.slice();
    next[index] = digit ?? "";
    const newValue = next.join("");
    onChange(newValue);
    if (digit && index < length - 1) focus(index + 1);
  }

  function handleKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const next = digits.slice();
        next[index] = "";
        onChange(next.join(""));
      } else if (index > 0) {
        focus(index - 1);
        const next = digits.slice();
        next[index - 1] = "";
        onChange(next.join(""));
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      focus(index - 1);
    } else if (e.key === "ArrowRight" && index < length - 1) {
      focus(index + 1);
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    onChange(pasted.padEnd(length, "").slice(0, length));
    const nextIndex = Math.min(pasted.length, length - 1);
    focus(nextIndex);
  }

  const isDisabled = disabled || state === "locked" || state === "verifying";

  return (
    <div
      className={[styles.root, state !== "idle" && state !== "verifying" ? styles[state] ?? "" : ""].join(" ")}
      role="group"
      aria-label="One-time code"
    >
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => { inputsRef.current[i] = el; }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          value={digit}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          disabled={isDisabled}
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${i + 1} of ${length}`}
          className={[
            styles.input,
            digit ? styles.filled : "",
            state === "error" ? styles.inputError : "",
            state === "success" ? styles.inputSuccess : "",
          ]
            .filter(Boolean)
            .join(" ")}
        />
      ))}
    </div>
  );
}
