import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { OtpInput, Button } from "@devotional/ui";
import { IconChevronLeft } from "@devotional/icons";
import { useAuth } from "../hooks/useAuth.js";
import styles from "./Code.module.css";

const RESEND_COOLDOWN = 30;

export function Code() {
  const [code, setCode] = useState("");
  const [otpState, setOtpState] = useState<"idle"|"verifying"|"error"|"success">("idle");
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { phone?: string; flag?: string } | null;
  const phone = state?.phone ?? "";
  const flag = state?.flag ?? "🇳🇬";
  const { verifyOtp, requestOtp, loading } = useAuth();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCountdown((c) => (c <= 1 ? (clearInterval(timerRef.current!), 0) : c - 1));
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, []);

  const handleVerify = async (c = code) => {
    if (c.length !== 6) return;
    setOtpState("verifying");
    const result = await verifyOtp(phone, c);
    if (result.ok) { setOtpState("success"); setTimeout(() => navigate("/"), 600); }
    else { setOtpState("error"); }
  };

  const handleResend = async () => {
    if (countdown > 0) return;
    await requestOtp(phone);
    setCountdown(RESEND_COOLDOWN);
    setCode("");
    setOtpState("idle");
    timerRef.current = setInterval(() => {
      setCountdown((c) => (c <= 1 ? (clearInterval(timerRef.current!), 0) : c - 1));
    }, 1000);
  };

  const maskedPhone = phone
    ? phone.slice(0, Math.max(4, phone.length - 4)).replace(/\d/g, "•") + phone.slice(-4)
    : "your number";

  return (
    <div className={styles.root}>
      <div className={styles.bg} />
      <div className={styles.inner}>
        {/* ── Back ── */}
        <Link to="/sign-in" className={styles.back} aria-label="Back">
          <IconChevronLeft size={20} />
        </Link>

        {/* ── Logo zone ── */}
        <div className={styles.logoZone}>
          <div className={styles.msgIconWrap}>
            <svg className={styles.msgSvg} viewBox="0 0 56 56" fill="none" aria-hidden>
              <rect x="4" y="10" width="48" height="30" rx="5" fill="white" fillOpacity="0.92"/>
              <path d="M4 40 L4 44 L10 40 H52 V10 H4 V40Z" fill="white" fillOpacity="0.92"/>
              <line x1="14" y1="21" x2="42" y2="21" stroke="#C1603A" strokeWidth="2.5" strokeLinecap="round"/>
              <line x1="14" y1="29" x2="34" y2="29" stroke="#C1603A" strokeWidth="2.5" strokeLinecap="round"/>
              <circle cx="43" cy="13" r="8" fill="#C1603A"/>
              <text x="43" y="17" textAnchor="middle" fill="white" fontSize="10" fontWeight="700" fontFamily="system-ui">{flag}</text>
            </svg>
          </div>
          <p className={styles.logoTitle}>Check your messages</p>
          <p className={styles.logoSub}>
            We sent a 6-digit code to <strong>{maskedPhone}</strong>
          </p>
        </div>

        <div className={styles.sep} />

        {/* ── OTP ── */}
        <h1 className={styles.title}>Enter the code</h1>
        <div className={styles.otpWrap}>
          <OtpInput
            value={code}
            onChange={(v) => {
              setCode(v);
              if (otpState === "error") setOtpState("idle");
              if (v.length === 6) handleVerify(v);
            }}
            state={otpState}
          />
        </div>
        {otpState === "error" && (
          <p className={styles.error} role="alert">
            That code isn't right — double-check and try again.
          </p>
        )}
        <div className={styles.ctaWrap}>
          <Button
            fullWidth
            onClick={() => handleVerify()}
            loading={loading || otpState === "verifying"}
            disabled={code.length !== 6 || otpState === "success"}
          >
            {otpState === "success" ? "✓ Verified!" : "Verify"}
          </Button>
        </div>

        {/* ── Resend row — anchored to bottom ── */}
        <div className={styles.resendRow}>
          {countdown > 0 ? (
            <p className={styles.resendCooldown}>
              Resend code in <span>0:{String(countdown).padStart(2, "0")}</span>
            </p>
          ) : (
            <button className={styles.resendBtn} onClick={handleResend}>Resend code</button>
          )}
          <Link to="/sign-in" className={styles.changeNum}>Change number</Link>
        </div>
      </div>
    </div>
  );
}
