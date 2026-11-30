import styles from "./SignIn.module.css";
import { Button } from "@devotional/ui";
import { useState } from "react";

export function SignIn() {
  const [email, setEmail] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // POST /v1/admin/auth/magic-link
  };

  return (
    <div className={styles.root}>
      <div className={styles.card}>
        <h1 className={styles.title}>Daily Word</h1>
        <p className={styles.sub}>Back office · Staff sign-in</p>
        <form onSubmit={handleSubmit} className={styles.form}>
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
          <Button type="submit" fullWidth disabled={!email.includes("@")}>
            Send magic link
          </Button>
        </form>
      </div>
    </div>
  );
}
