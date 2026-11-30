/** Typed API client for the reader API. */

let _accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  _accessToken = token;
  if (token) {
    try { localStorage.setItem("at", token); } catch {}
  } else {
    try { localStorage.removeItem("at"); } catch {}
  }
}

export function getAccessToken(): string | null {
  if (_accessToken) return _accessToken;
  try { _accessToken = localStorage.getItem("at"); } catch {}
  return _accessToken;
}

export function clearAuth() {
  _accessToken = null;
  try { localStorage.removeItem("at"); } catch {}
}

class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = getAccessToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(path, { ...init, headers });

  if (!res.ok) {
    let code = "api_error";
    let message = `HTTP ${res.status}`;
    try {
      const body = await res.json() as { error?: { code?: string; message?: string } };
      code = body.error?.code ?? code;
      message = body.error?.message ?? message;
    } catch {}
    throw new ApiError(res.status, code, message);
  }

  return res.json() as Promise<T>;
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export const auth = {
  requestOtp: (phone: string) =>
    request<{ message: string }>("/v1/auth/otp/request", {
      method: "POST",
      body: JSON.stringify({ phone, purpose: "sign_in" }),
    }),

  verifyOtp: (phone: string, code: string, deviceLabel?: string) =>
    request<{ accessToken: string; isNew: boolean; hasProfile: boolean }>("/v1/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ phone, code, deviceLabel }),
    }),

  refresh: () =>
    request<{ accessToken: string }>("/v1/auth/refresh", { method: "POST" }),

  signOut: () =>
    request<{ ok: boolean }>("/v1/auth/sign-out", { method: "POST" }),
};

// ── Today ─────────────────────────────────────────────────────────────────────

export interface DevotionalOut {
  id: string;
  date: string;
  lang: string;
  title: string;
  scriptureRef: string;
  scriptureText: string;
  reflection: string;
  prayer: string;
  shareLine: string;
  isRead?: boolean;
  isBookmarked?: boolean;
}

export interface ReadState {
  isRead: boolean;
  readAt: string | null;
  source: "read" | "listen" | null;
}

export interface WeekDay {
  date: string;
  dayOfWeek: number;
  status: "read" | "grace" | "missed" | "today" | "upcoming" | "none";
}

export interface StreakOut {
  current: number;
  longest: number;
  startedOn: string | null;
  graceUsedThisWeek: boolean;
  graceUsedOn: string | null;
  thisWeek: WeekDay[];
  status: "active" | "grace" | "lost" | "new";
}

export interface TodayResponse {
  devotional: DevotionalOut | null;
  readState: ReadState;
  streak: StreakOut;
  localDate: string;
}

export const reader = {
  today: () => request<TodayResponse>("/v1/today"),

  devotional: (date: string) => request<DevotionalOut>(`/v1/devotionals/${date}`),

  createRead: (payload: { devotionalId: string; localDate: string; clientTime: string; source: "read" | "listen"; clientId: string }) =>
    request<{ ok: boolean }>("/v1/reads", { method: "POST", body: JSON.stringify(payload) }),

  streak: () => request<StreakOut>("/v1/streak"),

  me: () => request<{
    id: string; timezone: string; readingLang: string; listeningLang: string;
    reminderEnabled: boolean; reminderTime?: string; appearance: string; textSize: string;
  }>("/v1/me"),

  updateMe: (body: {
    appearance?: string;
    textSize?: string;
    readingLang?: string;
    listeningLang?: string;
    reminderEnabled?: boolean;
    reminderTime?: string;
  }) =>
    request<{ ok: boolean }>("/v1/me", { method: "PATCH", body: JSON.stringify(body) }),
};

// ── Bookmarks ─────────────────────────────────────────────────────────────────

export interface BookmarkItem {
  devotionalId: string;
  date: string;
  title: string;
  scriptureRef: string;
  createdAt: string;
}

export const bookmarkApi = {
  list: () => request<BookmarkItem[]>("/v1/bookmarks"),
  add: (devotionalId: string) =>
    request<{ ok: boolean }>(`/v1/bookmarks/${devotionalId}`, { method: "PUT" }),
  remove: (devotionalId: string) =>
    request<{ ok: boolean }>(`/v1/bookmarks/${devotionalId}`, { method: "DELETE" }),
};

// ── Shares ────────────────────────────────────────────────────────────────────

export const shareApi = {
  create: (body: {
    devotionalId: string;
    lang: string;
    style: "terracotta" | "ivory" | "night";
    format: "story" | "square";
  }) =>
    request<{ id: string; url: string }>("/v1/shares", { method: "POST", body: JSON.stringify(body) }),

  logEvent: (body: {
    target: string;
    shareId?: string;
    style?: string;
    format?: string;
  }) =>
    request<{ ok: boolean }>("/v1/share-events", { method: "POST", body: JSON.stringify(body) }),
};
