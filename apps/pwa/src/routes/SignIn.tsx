import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@devotional/ui";
import { useAuth } from "../hooks/useAuth.js";
import styles from "./SignIn.module.css";

const DIAL_CODES = [
  { code: "+234", label: "🇳🇬 +234" },
  { code: "+233", label: "🇬🇭 +233" },
  { code: "+254", label: "🇰🇪 +254" },
  { code: "+27", label: "🇿🇦 +27" },
];

export function SignIn() {
  const [phone, setPhone] = useState("");
  const [dialCode, setDialCode] = useState("+234");
  const navigate = useNavigate();
  const { requestOtp, loading, error } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const full = `${dialCode}${phone.replace(/\s/g, "")}`;
    const ok = await requestOtp(full);
    if (ok) navigate("/sign-in/code", { state: { phone: full } });
  };

  return (
    <div className={styles.root}>
      <div className={styles.inner}>
        <h1 className={styles.title}>What's your phone number?</h1>
        <p className={styles.helper}>We'll text you a 6-digit code. No password needed.</p>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.phoneRow}>
            <select
              className={styles.dialCode}
              value={dialCode}
              onChange={(e) => setDialCode(e.target.value)}
              aria-label="Country code"
            >
              {DIAL_CODES.map((d) => (
                <option key={d.code} value={d.code}>{d.label}</option>
              ))}
            </select>
            <input
              type="tel"
              className={styles.phoneInput}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="080 000 0000"
              autoComplete="tel-national"
              autoFocus
              inputMode="tel"
            />
          </div>
          {error && <p className={styles.error}>{error}</p>}
          <Button type="submit" fullWidth disabled={phone.replace(/\s/g, "").length < 7} loading={loading}>
            Send code
          </Button>
        </form>
        <p className={styles.legal}>
          By continuing you agree to our <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.
        </p>
      </div>
    </div>
  );
}
