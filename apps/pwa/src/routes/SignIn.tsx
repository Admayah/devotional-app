import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@devotional/ui";
import { IconChevronLeft, IconChevronDown } from "@devotional/icons";
import { useAuth } from "../hooks/useAuth.js";
import styles from "./SignIn.module.css";

const COUNTRIES = [
  { dial: "+234", flag: "🇳🇬", name: "Nigeria",      placeholder: "0801 234 5678" },
  { dial: "+233", flag: "🇬🇭", name: "Ghana",        placeholder: "024 123 4567" },
  { dial: "+254", flag: "🇰🇪", name: "Kenya",        placeholder: "0712 345 678" },
  { dial: "+27",  flag: "🇿🇦", name: "South Africa", placeholder: "071 234 5678" },
  { dial: "+256", flag: "🇺🇬", name: "Uganda",       placeholder: "0712 345 678" },
  { dial: "+255", flag: "🇹🇿", name: "Tanzania",     placeholder: "0712 345 678" },
];

export function SignIn() {
  const [phone, setPhone] = useState("");
  const [countryIdx, setCountryIdx] = useState(0);
  const navigate = useNavigate();
  const { requestOtp, loading, error } = useAuth();
  const country = COUNTRIES[countryIdx]!;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/[\s\-()]/g, "");
    const local = digits.startsWith("0") ? digits.slice(1) : digits;
    const full = `${country.dial}${local}`;
    const ok = await requestOtp(full);
    if (ok) navigate("/sign-in/code", { state: { phone: full, flag: country.flag } });
  };

  const bare = phone.replace(/[\s\-()]/g, "");
  const local = bare.startsWith("0") ? bare.slice(1) : bare;
  const canSubmit = local.length >= 7 && local.length <= 15;

  return (
    <div className={styles.root}>
      <div className={styles.bg} />
      <div className={styles.inner}>
        {/* ── Back ── */}
        <Link to="/welcome" className={styles.back} aria-label="Back">
          <IconChevronLeft size={20} />
        </Link>

        {/* ── Logo zone ── */}
        <div className={styles.logoZone}>
          <div className={styles.flameWrap}>
            <svg
              className={styles.flameSvg}
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden
            >
              <path
                d="M24 6C24 6 39 15 39 27C39 35.3 32.3 42 24 42C15.7 42 9 35.3 9 27C9 15 24 6 24 6Z"
                fill="white"
                fillOpacity="0.9"
              />
              <path
                d="M24 18C24 18 31 24 31 29C31 32.9 27.9 36 24 36C20.1 36 17 32.9 17 29C17 24 24 18 24 18Z"
                fill="#C1603A"
                fillOpacity="0.5"
              />
            </svg>
          </div>
          <p className={styles.wordmark}>Daily Word</p>
          <p className={styles.openQuote}>"</p>
          <blockquote className={styles.verse}>
            Your word is a lamp to my feet
            <br />
            and a light to my path.
            <cite className={styles.ref}>Psalm 119:105</cite>
          </blockquote>
        </div>

        <div className={styles.sep} />

        {/* ── Form ── */}
        <h1 className={styles.title}>Enter your phone number</h1>
        <p className={styles.helper}>No password needed — we'll text you a code.</p>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.phoneRow}>
            <label className={styles.flagWrap} aria-label="Country">
              <span className={styles.flagEmoji}>{country.flag}</span>
              <span className={styles.dialCode}>{country.dial}</span>
              <IconChevronDown size={14} className={styles.chevron} />
              <select
                className={styles.flagSelect}
                value={countryIdx}
                onChange={(e) => { setCountryIdx(Number(e.target.value)); setPhone(""); }}
                aria-label="Country code"
              >
                {COUNTRIES.map((c, i) => (
                  <option key={c.dial} value={i}>{c.flag} {c.name} ({c.dial})</option>
                ))}
              </select>
            </label>
            <input
              type="tel"
              className={styles.phoneInput}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={country.placeholder}
              autoComplete="tel-national"
              autoFocus
              inputMode="tel"
            />
          </div>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <div className={styles.ctaWrap}>
            <Button type="submit" fullWidth disabled={!canSubmit} loading={loading}>
              Send code
            </Button>
          </div>
        </form>

        {/* ── Legal — anchored to bottom ── */}
        <p className={styles.legal}>
          By continuing you agree to our{" "}
          <a href="/terms">Terms</a> and{" "}
          <a href="/privacy">Privacy Policy</a>.
        </p>
      </div>
    </div>
  );
}
