import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@devotional/ui";
import { authApi, setAdminToken } from "../lib/api.js";
import styles from "./SignIn.module.css";

export function SignIn() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("loading");
    setErrorMsg("");
    try {
      const res = await authApi.requestMagicLink(email);
      if (res._devToken) {
        // Dev mode: auto-verify immediately
        const { token } = await authApi.verifyMagicLink(res._devToken);
        setAdminToken(token);
        navigate("/", { replace: true });
      } else {
        setState("sent");
      }
    } catch (err) {
      setErrorMsg((err as Error).message);
      setState("error");
    }
  };

  if (state === "sent") {
    return (
      <div className={styles.root}>
        <div className={styles.card}>
          <h1 className={styles.title}>Daily Word</h1>
          <p className={styles.sub}>Check your email</p>
          <p className={styles.hint}>
            We sent a sign-in link to <strong>{email}</strong>. Click it to continue.
          </p>
          <button className={styles.linkBtn} onClick={() => setState("idle")}>
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <div className={styles.card}>
        <h1 className={styles.title}>Daily Word</h1>
        <p className={styles.sub}>Back office · Staff sign-in</p>
        {state === "error" && (
          <p className={styles.error} role="alert">{errorMsg || "Something went wrong."}</p>
        )}
        <form onSubmit={(e) => void handleSubmit(e)} className={styles.form}>
          <label className={styles.label} htmlFor="email">Work email</label>
          <input
            id="email"
            type="email"
            className={styles.input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
          <Button type="submit" fullWidth disabled={!email.includes("@")} loading={state === "loading"}>
            Send magic link
          </Button>
        </form>
      </div>
    </div>
  );
}
