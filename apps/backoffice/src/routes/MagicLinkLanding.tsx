import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi, setAdminToken } from "../lib/api.js";
import styles from "./SignIn.module.css";

export function MagicLinkLanding() {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) { setError("Missing token."); return; }

    authApi.verifyMagicLink(token)
      .then(({ token: jwt }) => {
        setAdminToken(jwt);
        navigate("/", { replace: true });
      })
      .catch((err: Error) => setError(err.message));
  }, [navigate]);

  if (error) {
    return (
      <div className={styles.root}>
        <div className={styles.card}>
          <h1 className={styles.title}>Daily Word</h1>
          <p className={styles.error} role="alert">{error}</p>
          <a className={styles.linkBtn} href="/sign-in">Back to sign-in</a>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <div className={styles.card}>
        <h1 className={styles.title}>Daily Word</h1>
        <p className={styles.sub}>Signing you in…</p>
      </div>
    </div>
  );
}
