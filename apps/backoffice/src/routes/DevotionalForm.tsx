import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, StatusChip } from "@devotional/ui";
import { adminApi, type DevotionalStatus } from "../lib/api.js";
import styles from "./DevotionalForm.module.css";

const TRANSLATIONS = ["KJV", "NIV", "ESV", "NKJV", "NLT", "MSG"];

export function DevotionalForm() {
  const { id } = useParams<{ id?: string }>();
  const isNew = !id;
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [date, setDate] = useState("");
  const [title, setTitle] = useState("");
  const [scriptureRef, setScriptureRef] = useState("");
  const [translationCode, setTranslationCode] = useState("KJV");
  const [scriptureText, setScriptureText] = useState("");
  const [reflection, setReflection] = useState("");
  const [prayer, setPrayer] = useState("");
  const [shareLine, setShareLine] = useState("");
  const [note, setNote] = useState("");
  const [currentStatus, setCurrentStatus] = useState<DevotionalStatus>("draft");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: existing, isLoading: isLoadingExisting } = useQuery({
    queryKey: ["admin", "devotional", id],
    queryFn: () => adminApi.getDevotional(id!),
    enabled: !isNew,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!existing) return;
    setDate(existing.date);
    setCurrentStatus(existing.status);
    const en = existing.versions.find((v) => v.lang === "en");
    if (en) {
      setTitle(en.title);
      setScriptureRef(en.scriptureRef);
      setTranslationCode(en.translationCode);
      setScriptureText(en.scriptureText);
      setReflection(en.reflection);
      setPrayer(en.prayer);
      setShareLine(en.shareLine ?? "");
    }
  }, [existing]);

  const { mutate: saveDraft, isPending: isSaving } = useMutation<{ id: string } | { ok: boolean }, Error, void>({
    mutationFn: () => {
      const body: Record<string, unknown> = {
        date, title, scriptureRef, translationCode, scriptureText, reflection, prayer,
      };
      if (shareLine) body.shareLine = shareLine;
      if (note) body.note = note;
      if (isNew) return adminApi.createDevotional(body);
      return adminApi.updateDevotional(id!, body);
    },
    onSuccess: (data) => {
      void qc.invalidateQueries({ queryKey: ["admin", "devotionals"] });
      if (isNew && "id" in data) {
        navigate(`/devotionals/${data.id}`, { replace: true });
        return;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    },
    onError: (err) => setError((err as Error).message),
  });

  const { mutate: submitForReview, isPending: isSubmitting } = useMutation({
    mutationFn: () => adminApi.submitDevotional(id!, note || undefined),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "devotionals"] });
      setCurrentStatus("in_review");
    },
    onError: (err) => setError((err as Error).message),
  });

  const { mutate: schedule, isPending: isScheduling } = useMutation({
    mutationFn: () => adminApi.scheduleDevotional(id!),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "devotionals"] });
      setCurrentStatus("scheduled");
    },
    onError: (err) => setError((err as Error).message),
  });

  const { mutate: unschedule, isPending: isUnscheduling } = useMutation({
    mutationFn: () => adminApi.unscheduleDevotional(id!),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "devotionals"] });
      setCurrentStatus("draft");
    },
    onError: (err) => setError((err as Error).message),
  });

  const anyPending = isSaving || isSubmitting || isScheduling || isUnscheduling;

  return (
    <div className={styles.root}>
      <aside className={styles.sidebar}>
        <div className={styles.wordmark}>Daily Word</div>
        <nav className={styles.nav}>
          <a className={styles.navItem} href="/">Dashboard</a>
          <a className={styles.navItem} href="/devotionals" aria-current="page">Devotionals</a>
          <a className={styles.navItem} href="/team">Team</a>
          <a className={styles.navItem} href="/voices">Voices</a>
        </nav>
      </aside>

      <main className={styles.main}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <button className={styles.back} onClick={() => navigate("/devotionals")}>← Back</button>
            <h1 className={styles.title}>{isNew ? "New devotional" : "Edit devotional"}</h1>
          </div>
          {!isNew && <StatusChip status={currentStatus} />}
        </header>

        {!isNew && isLoadingExisting && (
          <p className={styles.loadingMsg}>Loading…</p>
        )}

        {error && (
          <div className={styles.errorBanner} role="alert">
            <span>{error}</span>
            <button className={styles.dismissBtn} onClick={() => setError(null)} aria-label="Dismiss">×</button>
          </div>
        )}

        <form
          className={styles.form}
          onSubmit={(e) => { e.preventDefault(); saveDraft(); }}
          noValidate
        >
          <div className={styles.formRow}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="date">Date *</label>
              <input
                id="date"
                type="date"
                className={styles.input}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="translation">Bible translation</label>
              <select
                id="translation"
                className={styles.select}
                value={translationCode}
                onChange={(e) => setTranslationCode(e.target.value)}
              >
                {TRANSLATIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label className={styles.label} htmlFor="title">Title *</label>
              <span className={styles.counter}>{title.length}/80</span>
            </div>
            <input
              id="title"
              type="text"
              className={styles.input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Walking in the Light"
              required
              maxLength={80}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="scriptureRef">Scripture reference *</label>
            <input
              id="scriptureRef"
              type="text"
              className={styles.input}
              value={scriptureRef}
              onChange={(e) => setScriptureRef(e.target.value)}
              placeholder="e.g. John 3:16-17"
              required
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="scriptureText">
              Scripture text <span className={styles.optLabel}>(optional — auto-fetched if blank)</span>
            </label>
            <textarea
              id="scriptureText"
              className={[styles.textarea, styles.textareaSm].join(" ")}
              value={scriptureText}
              onChange={(e) => setScriptureText(e.target.value)}
              placeholder="Paste the Bible verse here…"
              rows={3}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="reflection">Reflection *</label>
            <textarea
              id="reflection"
              className={styles.textarea}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="Write the daily reflection here…"
              rows={12}
              required
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="prayer">Prayer *</label>
            <textarea
              id="prayer"
              className={[styles.textarea, styles.textareaSm].join(" ")}
              value={prayer}
              onChange={(e) => setPrayer(e.target.value)}
              placeholder="Write the closing prayer here…"
              rows={5}
              required
            />
          </div>

          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label className={styles.label} htmlFor="shareLine">
                Share line <span className={styles.optLabel}>(optional, max 140)</span>
              </label>
              <span className={styles.counter}>{shareLine.length}/140</span>
            </div>
            <input
              id="shareLine"
              type="text"
              className={styles.input}
              value={shareLine}
              onChange={(e) => setShareLine(e.target.value)}
              placeholder="A punchy one-liner for social sharing…"
              maxLength={140}
            />
          </div>

          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label className={styles.label} htmlFor="note">
                Internal note <span className={styles.optLabel}>(optional, max 500)</span>
              </label>
              <span className={styles.counter}>{note.length}/500</span>
            </div>
            <textarea
              id="note"
              className={[styles.textarea, styles.textareaSm].join(" ")}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Notes for the editor or reviewer…"
              rows={3}
              maxLength={500}
            />
          </div>

          <div className={styles.formActions}>
            <Button
              type="submit"
              variant="secondary"
              loading={isSaving}
              disabled={anyPending && !isSaving}
            >
              Save draft
            </Button>

            {!isNew && currentStatus === "draft" && (
              <Button
                type="button"
                variant="primary"
                loading={isSubmitting}
                disabled={anyPending && !isSubmitting}
                onClick={() => submitForReview()}
              >
                Submit for review
              </Button>
            )}

            {!isNew && currentStatus === "in_review" && (
              <Button
                type="button"
                variant="primary"
                loading={isScheduling}
                disabled={anyPending && !isScheduling}
                onClick={() => schedule()}
              >
                Schedule
              </Button>
            )}

            {!isNew && currentStatus === "scheduled" && (
              <Button
                type="button"
                variant="secondary"
                loading={isUnscheduling}
                disabled={anyPending && !isUnscheduling}
                onClick={() => unschedule()}
              >
                Unschedule
              </Button>
            )}

            {saved && <span className={styles.savedMsg} role="status">Saved ✓</span>}
          </div>
        </form>
      </main>
    </div>
  );
}
