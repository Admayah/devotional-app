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
  const [segment, setSegment] = useState("all");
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
        <h1>Back Office UI Gallery</h1>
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
        <h2>Buttons</h2>
        <div className={styles.row}>
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="text">Text</Button>
          <Button variant="danger">Danger</Button>
          <Button loading>Loading</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm">Small</Button>
        </div>
      </section>

      <section>
        <h2>Status Chips</h2>
        <div className={styles.row}>
          <StatusChip status="draft" />
          <StatusChip status="in_review" />
          <StatusChip status="scheduled" />
          <StatusChip status="published" />
        </div>
      </section>

      <section>
        <h2>Chips + Toggle + Segmented</h2>
        <div className={styles.row}>
          <Chip>Default</Chip>
          <Chip variant="active">Active</Chip>
          <Chip onRemove={() => {}}>Removable</Chip>
        </div>
        <Toggle label="Notifications" checked={toggle} onChange={(e) => setToggle(e.target.checked)} />
        <SegmentedControl
          aria-label="Filter"
          options={[{ value: "all", label: "All" }, { value: "mine", label: "Mine" }, { value: "review", label: "In Review" }]}
          value={segment}
          onChange={setSegment}
        />
      </section>

      <section>
        <h2>OTP + Skeleton + Avatar</h2>
        <OtpInput value={otp} onChange={setOtp} />
        <Skeleton width="60%" height={20} />
        <div className={styles.row}>
          <Avatar name="Tunde Bakare" size="sm" />
          <Avatar name="Adaeze Okafor" size="md" />
          <Avatar name="Kwame Mensah" size="lg" />
        </div>
      </section>

      <section>
        <h2>Overlays</h2>
        <div className={styles.row}>
          <Button onClick={() => setSheetOpen(true)}>Bottom Sheet</Button>
          <Button variant="danger" onClick={() => setDialogOpen(true)}>Alert Dialog</Button>
        </div>
        <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Assign reviewer">
          <p style={{ color: "var(--text-primary)" }}>Sheet content</p>
          <Button onClick={() => setSheetOpen(false)}>Close</Button>
        </BottomSheet>
        <AlertDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Delete devotional?"
          description="This permanently removes the devotional and all its versions. This can't be undone."
          confirmLabel="Delete"
          onConfirm={() => setDialogOpen(false)}
          variant="danger"
        />
      </section>
    </div>
  );
}
