import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { OtpInput, Button } from "@devotional/ui";
import { useAuth } from "../hooks/useAuth.js";
import styles from "./Code.module.css";

const RESEND_COOLDOWN = 30;

export function Code() {
  const [code, setCode] = useState("");
  const [otpState, setOtpState] = useState<"idle" | "verifying" | "error" | "success">("idle");
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const navigate = useNavigate();
  const location = useLocation();
  const phone = (location.state as { phone?: string } | null)?.phone ?? "";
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
    if (result.ok) {
      setOtpState("success");
      setTimeout(() => navigate("/"), 600);
    } else {
      setOtpState("error");
    }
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

  return (
    <div className={styles.root}>
      <div className={styles.inner}>
        <h1 className={styles.title}>Enter the code</h1>
        <p className={styles.sub}>Sent to {phone || "+234…"}</p>
        <OtpInput
          value={code}
          onChange={(v) => {
            setCode(v);
            if (otpState === "error") setOtpState("idle");
            if (v.length === 6) handleVerify(v);
          }}
          state={otpState}
        />
        {otpState === "error" && (
          <p className={styles.error}>That code isn't right. Try again.</p>
        )}
        <Button
          fullWidth
          onClick={() => handleVerify()}
          loading={loading || otpState === "verifying"}
          disabled={code.length !== 6}
        >
          Verify
        </Button>
        <button
          className={styles.resend}
          onClick={handleResend}
          disabled={countdown > 0}
        >
          {countdown > 0 ? `Resend code in 0:${String(countdown).padStart(2, "0")}` : "Resend code"}
        </button>
      </div>
    </div>
  );
}
