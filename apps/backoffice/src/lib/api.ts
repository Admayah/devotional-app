async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers as Record<string, string> | undefined ?? {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: { message?: string } };
    throw new Error(body.error?.message ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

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

export const adminApi = {
  listDevotionals: (params?: { page?: number; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.status) qs.set("status", params.status);
    return request<{ data: DevotionalRow[]; total: number; page: number }>(
      `/v1/admin/devotionals?${qs.toString()}`,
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
};
