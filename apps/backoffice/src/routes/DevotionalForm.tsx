import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, StatusChip, Skeleton } from "@devotional/ui";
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

  const [seasonBadge, setSeasonBadge] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const { mutate: generate, isPending: isGenerating } = useMutation({
    mutationFn: () => adminApi.generateDevotional({ ...(date ? { date } : {}), translationCode }),
    onSuccess: (data) => {
      setDate(data.date);
      setTitle(data.title);
      setScriptureRef(data.scriptureRef);
      setTranslationCode(data.translationCode);
      setScriptureText(data.scriptureText);
      setReflection(data.reflection);
      setPrayer(data.prayer);
      setShareLine(data.shareLine);
      setSeasonBadge(data.seasonDetail);
    },
    onError: (err) => setError((err as Error).message),
  });

  const anyPending = isSaving || isSubmitting || isScheduling || isUnscheduling;

  return (
    <div className={styles.root}>
      {/* ── Sidebar ── */}
      <aside className={styles.sidebar}>
        <div className={styles.wordmark}>Daily Word</div>
        <nav className={styles.nav}>
          <a className={styles.navItem} href="/">Dashboard</a>
          <a className={styles.navItem} href="/devotionals" aria-current="page">Devotionals</a>
          <a className={styles.navItem} href="/team">Team</a>
          <a className={styles.navItem} href="/voices">Voices</a>
        </nav>
      </aside>

      {/* ── Main ── */}
      <main className={styles.main}>
        <div className={styles.inner}>
          <header className={styles.header}>
            <div className={styles.headerLeft}>
              <button className={styles.back} onClick={() => navigate("/devotionals")}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M19 12H5M12 19l-7-7 7-7"/>
                </svg>
                Back
              </button>
              <h1 className={styles.title}>{isNew ? "New devotional" : "Edit devotional"}</h1>
            </div>
            <div className={styles.headerRight}>
              {!isNew && <StatusChip status={currentStatus} />}
              {(title || reflection) && (
                <button
                  type="button"
                  className={styles.previewBtn}
                  onClick={() => setShowPreview(true)}
                  title="Preview how this devotional will look in the app"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                  </svg>
                  Preview
                </button>
              )}
              <button
                type="button"
                className={styles.generateBtn}
                onClick={() => generate()}
                disabled={isGenerating || anyPending}
                title="Auto-generate a devotional for the current season"
              >
                {isGenerating ? (
                  <>
                    <span className={styles.generateSpinner} aria-hidden />
                    Generating…
                  </>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                    </svg>
                    Auto-generate
                  </>
                )}
              </button>
            </div>
          </header>

          {seasonBadge && (
            <div className={styles.seasonBadge} role="status">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/>
              </svg>
              {seasonBadge}
            </div>
          )}

          {error && (
            <div className={styles.errorBanner} role="alert">
              <span>{error}</span>
              <button className={styles.dismissBtn} onClick={() => setError(null)} aria-label="Dismiss">×</button>
            </div>
          )}

          {/* ── Loading skeleton (edit mode only) ── */}
          {!isNew && isLoadingExisting ? (
            <div className={styles.loadingForm}>
              <div className={styles.loadingSection}>
                <Skeleton width="25%" height={11} borderRadius="4px" />
                <div className={styles.loadingRow}>
                  <Skeleton width="100%" height={42} borderRadius="8px" />
                  <Skeleton width="100%" height={42} borderRadius="8px" />
                </div>
                <Skeleton width="100%" height={42} borderRadius="8px" />
              </div>
              <div className={styles.loadingSection}>
                <Skeleton width="25%" height={11} borderRadius="4px" />
                <Skeleton width="100%" height={42} borderRadius="8px" />
                <Skeleton width="100%" height={80} borderRadius="8px" />
              </div>
              <div className={styles.loadingSection}>
                <Skeleton width="25%" height={11} borderRadius="4px" />
                <Skeleton width="100%" height={220} borderRadius="8px" />
                <Skeleton width="100%" height={110} borderRadius="8px" />
              </div>
              <div className={styles.loadingSection}>
                <Skeleton width="25%" height={11} borderRadius="4px" />
                <Skeleton width="100%" height={42} borderRadius="8px" />
                <Skeleton width="100%" height={80} borderRadius="8px" />
              </div>
            </div>
          ) : (
            <form
              className={styles.form}
              onSubmit={(e) => { e.preventDefault(); saveDraft(); }}
              noValidate
            >
              {/* ── Overview ── */}
              <section className={styles.section}>
                <h2 className={styles.sectionLabel}>Overview</h2>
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
              </section>

              {/* ── Scripture ── */}
              <section className={styles.section}>
                <h2 className={styles.sectionLabel}>Scripture</h2>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="scriptureRef">Reference *</label>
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
                    Verse text <span className={styles.optLabel}>(optional — auto-fetched if blank)</span>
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
              </section>

              {/* ── Content ── */}
              <section className={styles.section}>
                <h2 className={styles.sectionLabel}>Content</h2>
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
              </section>

              {/* ── Extras ── */}
              <section className={styles.section}>
                <h2 className={styles.sectionLabel}>Extras</h2>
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
              </section>

              {/* ── Actions (sticky) ── */}
              <div className={styles.formActions}>
                <div className={styles.formActionsLeft}>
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
                </div>

                {saved && <span className={styles.savedMsg} role="status">Saved ✓</span>}
              </div>
            </form>
          )}
        </div>
      </main>

      {/* ── Preview modal ── */}
      {showPreview && (
        <div className={styles.previewOverlay} role="dialog" aria-modal aria-label="Devotional preview" onClick={() => setShowPreview(false)}>
          <div className={styles.previewPanel} onClick={(e) => e.stopPropagation()}>
            <div className={styles.previewHeader}>
              <span className={styles.previewTitle}>Preview</span>
              <button className={styles.previewClose} onClick={() => setShowPreview(false)} aria-label="Close preview">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            <div className={styles.previewBody}>
              <div className={styles.previewCard}>
                {date && <p className={styles.previewDate}>{new Date(date + "T12:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>}
                {title && <h2 className={styles.previewHeading}>{title}</h2>}
                {scriptureRef && (
                  <div className={styles.previewScripture}>
                    <p className={styles.previewScriptureRef}>{scriptureRef} · {translationCode}</p>
                    {scriptureText && <p className={styles.previewScriptureText}>"{scriptureText}"</p>}
                  </div>
                )}
                {reflection && (
                  <div className={styles.previewSection}>
                    <h3 className={styles.previewSectionTitle}>Reflection</h3>
                    {reflection.split("\n").filter(Boolean).map((para, i) => (
                      <p key={i} className={styles.previewPara}>{para}</p>
                    ))}
                  </div>
                )}
                {prayer && (
                  <div className={styles.previewSection}>
                    <h3 className={styles.previewSectionTitle}>Prayer</h3>
                    {prayer.split("\n").filter(Boolean).map((para, i) => (
                      <p key={i} className={styles.previewPara}>{para}</p>
                    ))}
                  </div>
                )}
                {shareLine && (
                  <div className={styles.previewShareLine}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
                    </svg>
                    {shareLine}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Mobile bottom nav ── */}
      <nav className={styles.mobileNav} aria-label="Main navigation">
        <a className={styles.mobileNavItem} href="/">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 12L12 3l9 9"/><path d="M9 21V12h6v9"/>
          </svg>
          Dashboard
        </a>
        <a className={`${styles.mobileNavItem} ${styles.mobileNavActive}`} href="/devotionals">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
          </svg>
          Devotionals
        </a>
        <a className={styles.mobileNavItem} href="/team">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          Team
        </a>
      </nav>
    </div>
  );
}
