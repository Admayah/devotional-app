import { useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { auth, setAccessToken, clearAuth } from "../lib/api.js";

export function useAuth() {
  const qc = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestOtp = useCallback(async (phone: string) => {
    setLoading(true);
    setError(null);
    try {
      await auth.requestOtp(phone);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const verifyOtp = useCallback(async (phone: string, code: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await auth.verifyOtp(phone, code);
      setAccessToken(res.accessToken);
      await qc.invalidateQueries();
      return { ok: true as const, isNew: res.isNew };
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong.";
      setError(msg);
      return { ok: false as const, error: msg };
    } finally {
      setLoading(false);
    }
  }, [qc]);

  const signOut = useCallback(async () => {
    try { await auth.signOut(); } catch {}
    clearAuth();
    qc.clear();
  }, [qc]);

  return { requestOtp, verifyOtp, signOut, loading, error, clearError: () => setError(null) };
}
