import { useState } from "react";
import {
  Button, Chip, StatusChip, Toggle, SegmentedControl,
  BottomSheet, AlertDialog, OtpInput, Skeleton, Avatar,
} from "@devotional/ui";
import styles from "./DevUi.module.css";

export function DevUi() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [otp, setOtp] = useState("");
  const [toggle, setToggle] = useState(false);
  const [segment, setSegment] = useState("text");
  const [theme, setTheme] = useState<"light" | "dark" | "system">("system");

  const applyTheme = (t: "light" | "dark" | "system") => {
    setTheme(t);
    const root = document.documentElement;
    if (t === "light") root.setAttribute("data-theme", "light");
    else if (t === "dark") root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
  };

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <h1>UI Gallery — Phase 0</h1>
        <div className={styles.themeToggle}>
          {(["system", "light", "dark"] as const).map((t) => (
            <button
              key={t}
              className={[styles.themeBtn, theme === t ? styles.active : ""].join(" ")}
              onClick={() => applyTheme(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </header>

      <section>
        <h2>Button</h2>
        <div className={styles.row}>
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="text">Text</Button>
          <Button variant="danger">Danger</Button>
          <Button loading>Loading</Button>
          <Button disabled>Disabled</Button>
        </div>
        <div className={styles.row}>
          <Button size="sm">Small Primary</Button>
          <Button size="sm" variant="secondary">Small Secondary</Button>
        </div>
        <Button fullWidth>Full Width</Button>
      </section>

      <section>
        <h2>StatusChip</h2>
        <div className={styles.row}>
          <StatusChip status="draft" />
          <StatusChip status="in_review" />
          <StatusChip status="scheduled" />
          <StatusChip status="published" />
        </div>
      </section>

      <section>
        <h2>Chip</h2>
        <div className={styles.row}>
          <Chip>Default chip</Chip>
          <Chip variant="active">Active chip</Chip>
          <Chip onRemove={() => {}}>Removable</Chip>
        </div>
      </section>

      <section>
        <h2>Toggle</h2>
        <Toggle
          label="Daily reminder"
          checked={toggle}
          onChange={(e) => setToggle(e.target.checked)}
        />
      </section>

      <section>
        <h2>Segmented Control</h2>
        <SegmentedControl
          aria-label="Content type"
          options={[
            { value: "text", label: "Text" },
            { value: "audio", label: "Audio" },
            { value: "preview", label: "Preview" },
          ]}
          value={segment}
          onChange={setSegment}
        />
      </section>

      <section>
        <h2>OTP Input</h2>
        <div className={styles.col}>
          <OtpInput value={otp} onChange={setOtp} />
          <OtpInput value="123" onChange={() => {}} state="error" />
          <OtpInput value="123456" onChange={() => {}} state="success" />
        </div>
      </section>

      <section>
        <h2>Skeleton</h2>
        <div className={styles.col}>
          <Skeleton width="60%" height={24} />
          <Skeleton width="80%" height={16} />
          <Skeleton width="40%" height={16} />
          <Skeleton height={80} borderRadius="12px" />
        </div>
      </section>

      <section>
        <h2>Avatar</h2>
        <div className={styles.row}>
          <Avatar name="Tunde Bakare" size="sm" />
          <Avatar name="Adaeze Okafor" size="md" />
          <Avatar name="Kwame Mensah" size="lg" />
          <Avatar name="Wanjiru Kamau" size="lg" />
        </div>
      </section>

      <section>
        <h2>Bottom Sheet</h2>
        <Button onClick={() => setSheetOpen(true)}>Open sheet</Button>
        <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Share today's verse">
          <p style={{ color: "var(--text-primary)", lineHeight: 1.6 }}>Sheet content goes here. Closes on tap outside or Esc.</p>
          <Button onClick={() => setSheetOpen(false)}>Close</Button>
        </BottomSheet>
      </section>

      <section>
        <h2>Alert Dialog</h2>
        <Button variant="danger" onClick={() => setDialogOpen(true)}>Open danger dialog</Button>
        <AlertDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Delete your account?"
          description="This permanently deletes your streak, bookmarks and reading history. This can't be undone."
          confirmLabel="Delete account"
          onConfirm={() => setDialogOpen(false)}
          variant="danger"
        />
      </section>

      <section>
        <h2>Colour tokens</h2>
        <div className={styles.swatches}>
          {[
            ["--bg", "Background (Ivory)"],
            ["--surface", "Surface"],
            ["--accent", "Accent (Terracotta)"],
            ["--accent-fill", "Accent fill"],
            ["--teal", "Teal"],
            ["--gold", "Gold"],
            ["--border", "Border (Sand)"],
            ["--danger", "Danger"],
          ].map(([token, label]) => (
            <div key={token} className={styles.swatch}>
              <div className={styles.swatchColor} style={{ background: `var(${token})`, border: "1px solid var(--border)" }} />
              <span className={styles.swatchLabel}>{label}</span>
              <code className={styles.swatchToken}>{token}</code>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
