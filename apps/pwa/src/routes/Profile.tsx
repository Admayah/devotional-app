import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, Toggle, SegmentedControl } from "@devotional/ui";
import { reader as readerApi, auth as authApi, clearAuth } from "../lib/api.js";
import styles from "./Profile.module.css";

const LANG_OPTIONS = [
  { value: "en", label: "English" },
  { value: "yo", label: "Yorùbá" },
  { value: "ha", label: "Hausa" },
  { value: "pcm", label: "Pidgin" },
  { value: "ig", label: "Igbo" },
  { value: "sw", label: "Swahili" },
  { value: "tw", label: "Twi" },
  { value: "zu", label: "Zulu" },
];

export function Profile() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: profile, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => readerApi.me(),
    staleTime: 5 * 60_000,
  });

  const [appearance, setAppearance] = useState<"system" | "light" | "dark">("system");
  const [textSize, setTextSize] = useState<"standard" | "large">("standard");
  const [readingLang, setReadingLang] = useState("en");
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState("07:00");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setAppearance((profile.appearance as "system" | "light" | "dark") ?? "system");
    setTextSize((profile.textSize as "standard" | "large") ?? "standard");
    setReadingLang(profile.readingLang);
    setReminderEnabled(profile.reminderEnabled);
    if (profile.reminderTime) setReminderTime(profile.reminderTime);
  }, [profile]);

  const { mutate: save, isPending: isSaving } = useMutation({
    mutationFn: () => {
      const body: Parameters<typeof readerApi.updateMe>[0] = {
        appearance,
        textSize,
        readingLang,
        reminderEnabled,
      };
      if (reminderEnabled && reminderTime) body.reminderTime = reminderTime;
      return readerApi.updateMe(body);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["me"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    },
  });

  const { mutate: signOut, isPending: isSigningOut } = useMutation({
    mutationFn: () => authApi.signOut(),
    onSuccess: () => {
      clearAuth();
      qc.clear();
      navigate("/welcome", { replace: true });
    },
  });

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <button className={styles.back} onClick={() => navigate(-1)} aria-label="Go back">←</button>
        <h1 className={styles.title}>Settings</h1>
      </header>

      <div className={styles.scroll}>
        <div className={styles.inner}>
          {isLoading ? (
            <p className={styles.loading}>Loading…</p>
          ) : (
            <>
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>Reading language</h2>
                <div className={styles.langGrid}>
                  {LANG_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      className={[styles.langBtn, readingLang === opt.value ? styles.langBtnActive : ""].join(" ")}
                      onClick={() => setReadingLang(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>Appearance</h2>
                <SegmentedControl
                  aria-label="Appearance mode"
                  options={[
                    { value: "system", label: "System" },
                    { value: "light", label: "Light" },
                    { value: "dark", label: "Dark" },
                  ]}
                  value={appearance}
                  onChange={(v) => setAppearance(v as "system" | "light" | "dark")}
                />
              </section>

              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>Text size</h2>
                <SegmentedControl
                  aria-label="Text size"
                  options={[
                    { value: "standard", label: "Standard" },
                    { value: "large", label: "Large" },
                  ]}
                  value={textSize}
                  onChange={(v) => setTextSize(v as "standard" | "large")}
                />
              </section>

              <section className={styles.section}>
                <div className={styles.row}>
                  <div>
                    <h2 className={styles.sectionTitle}>Daily reminder</h2>
                    <p className={styles.sectionHint}>Notify me each day to read</p>
                  </div>
                  <Toggle
                    label="Daily reminder"
                    hideLabel
                    checked={reminderEnabled}
                    onChange={(e) => setReminderEnabled(e.target.checked)}
                  />
                </div>
                {reminderEnabled && (
                  <div className={styles.timeRow}>
                    <label className={styles.timeLabel} htmlFor="reminder-time">Reminder time</label>
                    <input
                      id="reminder-time"
                      type="time"
                      className={styles.timeInput}
                      value={reminderTime}
                      onChange={(e) => setReminderTime(e.target.value)}
                    />
                  </div>
                )}
              </section>

              <div className={styles.saveRow}>
                <Button variant="primary" onClick={() => save()} loading={isSaving}>
                  Save changes
                </Button>
                {saved && <span className={styles.savedMsg} role="status">Saved ✓</span>}
              </div>

              <div className={styles.danger}>
                <Button variant="danger" onClick={() => signOut()} loading={isSigningOut}>
                  Sign out
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
