import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminApi, type TeamMember, type StaffRole } from "../lib/api.js";
import styles from "./Team.module.css";

function roleBadge(role: StaffRole) {
  return <span className={styles.roleChip}>{role}</span>;
}

function statusBadge(status: TeamMember["status"]) {
  const cls = {
    active: styles.badgeActive,
    invited: styles.badgeInvited,
    deactivated: styles.badgeDeactivated,
  }[status] ?? "";
  return <span className={`${styles.badge} ${cls}`}>{status}</span>;
}

function InviteModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffRole>("writer");
  const [devToken, setDevToken] = useState<string | null>(null);
  const [formError, setFormError] = useState("");

  const { mutate, isPending } = useMutation({
    mutationFn: () => adminApi.inviteTeamMember({ email: email.trim(), role }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["team"] });
      if (data._devToken) {
        const url = `${window.location.origin}/accept-invite?token=${data._devToken}`;
        setDevToken(url);
      } else {
        onClose();
      }
    },
    onError: (err: Error) => setFormError(err.message),
  });

  if (devToken) {
    return (
      <div className={styles.overlay} onClick={onClose}>
        <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
          <h2 className={styles.modalTitle}>Invite sent</h2>
          <p style={{ fontSize: "var(--text-sm)", color: "var(--text-secondary)" }}>
            In production, an email would be sent. Dev link:
          </p>
          <div className={styles.devLink}>{devToken}</div>
          <div className={styles.modalActions}>
            <button className={styles.submitBtn} onClick={onClose}>Done</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h2 className={styles.modalTitle}>Invite team member</h2>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="invite-email">Email address</label>
          <input
            id="invite-email"
            type="email"
            className={styles.input}
            value={email}
            onChange={(e) => { setEmail(e.target.value); setFormError(""); }}
            placeholder="name@example.com"
            autoFocus
          />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="invite-role">Role</label>
          <select
            id="invite-role"
            className={styles.select}
            value={role}
            onChange={(e) => setRole(e.target.value as StaffRole)}
          >
            <option value="writer">Writer</option>
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        {formError && <p className={styles.formError}>{formError}</p>}
        <div className={styles.modalActions}>
          <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancel</button>
          <button
            type="button"
            className={styles.submitBtn}
            disabled={isPending || !email.trim()}
            onClick={() => mutate()}
          >
            {isPending ? "Sending…" : "Send invite"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Team() {
  const [showInvite, setShowInvite] = useState(false);
  const qc = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["team"],
    queryFn: ({ signal }) => adminApi.listTeam(signal),
  });

  const { mutate: deactivate } = useMutation({
    mutationFn: (id: string) => adminApi.deactivateMember(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team"] }),
  });

  const { mutate: reactivate } = useMutation({
    mutationFn: (id: string) => adminApi.reactivateMember(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team"] }),
  });

  return (
    <div className={styles.root}>
      {/* ── Sidebar ── */}
      <aside className={styles.sidebar}>
        <div className={styles.wordmark}>Daily Word</div>
        <nav className={styles.nav}>
          <a className={styles.navItem} href="/">Dashboard</a>
          <a className={styles.navItem} href="/devotionals">Devotionals</a>
          <a className={styles.navItem} href="/team" aria-current="page">Team</a>
        </nav>
      </aside>

      {/* ── Main ── */}
      <main className={styles.main}>
        <header className={styles.header}>
          <h1 className={styles.title}>Team</h1>
          <button className={styles.inviteBtn} onClick={() => setShowInvite(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Invite member
          </button>
        </header>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last active</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={5} className={styles.empty}>Loading…</td>
                </tr>
              )}
              {isError && (
                <tr>
                  <td colSpan={5} className={styles.error}>Failed to load team members.</td>
                </tr>
              )}
              {data && data.length === 0 && (
                <tr>
                  <td colSpan={5} className={styles.empty}>No team members yet. Invite someone to get started.</td>
                </tr>
              )}
              {data?.map((m) => (
                <tr key={m.id}>
                  <td>
                    <div className={styles.nameCell}>{m.name}</div>
                    <div className={styles.emailCell}>{m.email}</div>
                  </td>
                  <td>{roleBadge(m.role)}</td>
                  <td>{statusBadge(m.status)}</td>
                  <td style={{ color: "var(--text-secondary)", fontSize: "0.8rem" }}>
                    {m.lastActiveAt
                      ? new Date(m.lastActiveAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
                      : "—"}
                  </td>
                  <td>
                    <div className={styles.actions}>
                      {m.status === "deactivated" ? (
                        <button className={styles.actionBtn} onClick={() => reactivate(m.id)}>
                          Reactivate
                        </button>
                      ) : (
                        <button
                          className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                          onClick={() => { if (confirm(`Deactivate ${m.name}?`)) deactivate(m.id); }}
                        >
                          Deactivate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {/* ── Mobile nav ── */}
      <nav className={styles.mobileNav}>
        <a className={styles.mobileNavItem} href="/">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
          Dashboard
        </a>
        <a className={styles.mobileNavItem} href="/devotionals">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          Devotionals
        </a>
        <a className={styles.mobileNavItem} href="/team" aria-current="page">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          Team
        </a>
      </nav>

      {showInvite && <InviteModal onClose={() => setShowInvite(false)} />}
    </div>
  );
}
