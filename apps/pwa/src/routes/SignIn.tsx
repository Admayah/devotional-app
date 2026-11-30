import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@devotional/ui";
import styles from "./SignIn.module.css";

export function SignIn() {
  const [phone, setPhone] = useState("");
  const [dialCode] = useState("+234");
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Phase 1: call /v1/auth/otp/request
    navigate("/sign-in/code", { state: { phone: `${dialCode}${phone}` } });
  };

  return (
    <div className={styles.root}>
      <div className={styles.inner}>
        <h1 className={styles.title}>What's your phone number?</h1>
        <p className={styles.helper}>We'll text you a 6-digit code. No password needed.</p>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.phoneRow}>
            <button type="button" className={styles.dialCode}>{dialCode}</button>
            <input
              type="tel"
              className={styles.phoneInput}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="080 000 0000"
              autoComplete="tel-national"
              autoFocus
            />
          </div>
          <Button type="submit" fullWidth disabled={phone.length < 7}>
            Send code
          </Button>
        </form>
        <p className={styles.legal}>By continuing you agree to our <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.</p>
      </div>
    </div>
  );
}
