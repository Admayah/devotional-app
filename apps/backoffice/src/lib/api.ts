// ── Auth token storage ────────────────────────────────────────────────────────

export function getAdminToken(): string | null {
  try { return localStorage.getItem("admin_at"); } catch { return null; }
}

export function setAdminToken(token: string): void {
  try { localStorage.setItem("admin_at", token); } catch {}
}

export function clearAdminToken(): void {
  try { localStorage.removeItem("admin_at"); } catch {}
}

// ── HTTP client ───────────────────────────────────────────────────────────────

async function request<T>(path: string, init: RequestInit = {}, signal?: AbortSignal): Promise<T> {
  const token = getAdminToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined ?? {}),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(path, { ...init, headers, ...(signal != null ? { signal } : {}) });
  if (!res.ok) {
    if (res.status === 401) {
      clearAdminToken();
      window.location.href = "/sign-in";
    }
    const body = await res.json().catch(() => ({})) as { error?: { message?: string } };
    throw new Error(body.error?.message ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// ── Types ─────────────────────────────────────────────────────────────────────

export type DevotionalStatus = "draft" | "in_review" | "scheduled";

export interface DevotionalRow {
  id: string;
  date: string;
  status: DevotionalStatus;
  title?: string;
}

export interface VersionDetail {
  lang: string;
  title: string;
  scriptureRef: string;
  translationCode: string;
  scriptureText: string;
  reflection: string;
  prayer: string;
  shareLine: string;
  textStatus: string;
}

export interface DevotionalDetail {
  id: string;
  date: string;
  status: DevotionalStatus;
  versions: VersionDetail[];
}

export interface StaffInfo {
  id: string;
  email: string;
  name: string;
  role: string;
}

export type StaffRole = "writer" | "editor" | "admin";
export type StaffStatus = "invited" | "active" | "deactivated";

export interface TeamMember {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  status: StaffStatus;
  lastActiveAt: string | null;
}

export interface InviteInfo {
  email: string;
  role: StaffRole;
}

// ── Auth API ──────────────────────────────────────────────────────────────────

export const authApi = {
  requestMagicLink: (email: string) =>
    request<{ ok: boolean; _devToken?: string }>("/v1/admin/auth/magic-link", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  verifyMagicLink: (token: string) =>
    request<{ token: string; staff: StaffInfo }>(`/v1/admin/auth/magic-link/verify?token=${encodeURIComponent(token)}`),

  signOut: () =>
    request<{ ok: boolean }>("/v1/admin/auth/sign-out", { method: "POST", body: JSON.stringify({}) }),
};

// ── Public invite API (no auth) ───────────────────────────────────────────────

export const inviteApi = {
  getInvite: async (token: string): Promise<InviteInfo> => {
    const res = await fetch(`/v1/admin/invites/${encodeURIComponent(token)}`);
    if (!res.ok) {
      const body = await res.json().catch(() => ({})) as { error?: { message?: string } };
      throw new Error(body.error?.message ?? `HTTP ${res.status}`);
    }
    return res.json() as Promise<InviteInfo>;
  },

  acceptInvite: async (token: string, name: string): Promise<{ ok: boolean }> => {
    const res = await fetch(`/v1/admin/invites/${encodeURIComponent(token)}/accept`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({})) as { error?: { message?: string } };
      throw new Error(body.error?.message ?? `HTTP ${res.status}`);
    }
    return res.json() as Promise<{ ok: boolean }>;
  },
};

// ── Admin API ─────────────────────────────────────────────────────────────────

export const adminApi = {
  listDevotionals: (params?: { page?: number; status?: string }, signal?: AbortSignal) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.status) qs.set("status", params.status);
    return request<{ data: DevotionalRow[]; total: number; page: number }>(
      `/v1/admin/devotionals?${qs.toString()}`,
      {},
      signal,
    );
  },

  getDevotional: (id: string) =>
    request<DevotionalDetail | null>(`/v1/admin/devotionals/${id}`),

  createDevotional: (body: Record<string, unknown>) =>
    request<{ id: string }>("/v1/admin/devotionals", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateDevotional: (id: string, body: Record<string, unknown>) =>
    request<{ ok: boolean }>(`/v1/admin/devotionals/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  submitDevotional: (id: string, note?: string) =>
    request<{ ok: boolean }>(`/v1/admin/devotionals/${id}/submit`, {
      method: "POST",
      body: JSON.stringify({ note }),
    }),

  scheduleDevotional: (id: string) =>
    request<{ ok: boolean }>(`/v1/admin/devotionals/${id}/schedule`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  unscheduleDevotional: (id: string) =>
    request<{ ok: boolean }>(`/v1/admin/devotionals/${id}/unschedule`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  listTeam: (signal?: AbortSignal) =>
    request<TeamMember[]>("/v1/admin/team", {}, signal),

  inviteTeamMember: (body: { email: string; role: StaffRole }) =>
    request<{ ok: boolean; _devToken?: string }>("/v1/admin/invites", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  deactivateMember: (id: string) =>
    request<{ ok: boolean }>(`/v1/admin/team/${id}/deactivate`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  reactivateMember: (id: string) =>
    request<{ ok: boolean }>(`/v1/admin/team/${id}/reactivate`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  generateDevotional: (params?: { date?: string; translationCode?: string }) =>
    request<{
      date: string;
      title: string;
      scriptureRef: string;
      scriptureText: string;
      reflection: string;
      prayer: string;
      shareLine: string;
      translationCode: string;
      season: string;
      seasonDetail: string;
    }>("/v1/admin/devotionals/generate", {
      method: "POST",
      body: JSON.stringify(params ?? {}),
    }),
};
