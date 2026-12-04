import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { inviteApi, type InviteInfo } from "../lib/api.js";
import styles from "./AcceptInvite.module.css";

export function AcceptInvite() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") ?? "";

  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) {
      setLoadError("No invite token found in the link.");
      return;
    }
    inviteApi.getInvite(token)
      .then(setInvite)
      .catch((err: Error) => setLoadError(err.message));
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      await inviteApi.acceptInvite(token, name.trim());
      setDone(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className={styles.root}>
        <div className={styles.card}>
          <div className={styles.icon}>✓</div>
          <h1 className={styles.title}>You're in!</h1>
          <p className={styles.sub}>Your account has been created. Sign in with your email to get started.</p>
          <button className={styles.submitBtn} onClick={() => navigate("/sign-in")}>
            Go to sign in
          </button>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className={styles.root}>
        <div className={styles.card}>
          <h1 className={styles.title}>Invite not found</h1>
          <p className={styles.error}>{loadError}</p>
          <p className={styles.sub}>The link may have expired or already been used.</p>
        </div>
      </div>
    );
  }

  if (!invite) {
    return (
      <div className={styles.root}>
        <div className={styles.card}>
          <p className={styles.sub}>Checking invite…</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <div className={styles.card}>
        <div className={styles.wordmark}>Daily Word</div>
        <h1 className={styles.title}>Accept your invite</h1>
        <p className={styles.sub}>
          You've been invited as <strong>{invite.role}</strong> using <strong>{invite.email}</strong>.
          Enter your name to create your account.
        </p>
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="name">Your name</label>
            <input
              id="name"
              type="text"
              className={styles.input}
              value={name}
              onChange={(e) => { setName(e.target.value); setSubmitError(""); }}
              placeholder="Your full name"
              autoFocus
              required
            />
          </div>
          {submitError && <p className={styles.error}>{submitError}</p>}
          <button
            type="submit"
            className={styles.submitBtn}
            disabled={submitting || !name.trim()}
          >
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>
      </div>
    </div>
  );
}
