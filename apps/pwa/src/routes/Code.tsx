import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { OtpInput, Button } from "@devotional/ui";
import styles from "./Code.module.css";

export function Code() {
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "verifying" | "error" | "success">("idle");
  const navigate = useNavigate();
  const location = useLocation();
  const phone = (location.state as { phone?: string } | null)?.phone ?? "";

  const handleSubmit = async () => {
    if (code.length !== 6) return;
    setState("verifying");
    try {
      const res = await fetch("/v1/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });
      if (!res.ok) { setState("error"); return; }
      setState("success");
      setTimeout(() => navigate("/"), 600);
    } catch {
      setState("error");
    }
  };

  return (
    <div className={styles.root}>
      <div className={styles.inner}>
        <h1 className={styles.title}>Enter the code</h1>
        <p className={styles.sub}>Sent to {phone || "+234…"}</p>
        <OtpInput
          value={code}
          onChange={(v) => { setCode(v); if (v.length === 6) handleSubmit(); }}
          state={state === "error" ? "error" : state === "success" ? "success" : state === "verifying" ? "verifying" : "idle"}
        />
        {state === "error" && (
          <p className={styles.error}>That code isn't right. Try again.</p>
        )}
        <Button fullWidth onClick={handleSubmit} loading={state === "verifying"} disabled={code.length !== 6}>
          Verify
        </Button>
        <button className={styles.resend}>Resend code in 0:30</button>
      </div>
    </div>
  );
}
