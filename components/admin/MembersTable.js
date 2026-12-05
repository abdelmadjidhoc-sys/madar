"use client";

import { useState } from "react";
import { ROLES, ROLE_LABELS, canManageRole } from "@/lib/roles";

/**
 * Inline "set a new password" form on a member card (system admin only).
 * autoComplete="new-password" keeps the browser from filling in the admin's own password.
 */
function PasswordForm({ member, onDone }) {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (password.length < 8) {
      setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/members/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: member.id, password }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "حدث خطأ. حاول مرة أخرى");
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const inputId = "new-password-" + member.id;
  return (
    <form className="member-password" onSubmit={submit}>
      <label htmlFor={inputId}>كلمة المرور الجديدة لـ {member.fullName}</label>
      <div className="member-password-row">
        <input
          id={inputId}
          className="team-input"
          type={visible ? "text" : "password"}
          dir="ltr"
          autoComplete="new-password"
          minLength={8}
          maxLength={200}
          required
          autoFocus
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button className="team-btn team-btn--ghost" type="button" aria-pressed={visible} onClick={() => setVisible((v) => !v)}>
          {visible ? "إخفاء" : "إظهار"}
        </button>
        <button className="team-btn" type="submit" disabled={busy}>
          {busy ? "جارٍ الحفظ…" : "حفظ"}
        </button>
        <button className="team-btn team-btn--ghost" type="button" disabled={busy} onClick={() => onDone(true)}>
          إلغاء
        </button>
      </div>
      <p className={"member-message" + (error ? " is-error" : "")} role="status">
        {error || "8 أحرف على الأقل. سيصل العضو بريد بأن كلمة مروره تغيّرت، دون كلمة المرور نفسها."}
      </p>
    </form>
  );
}

/** The members page table. Every change is saved straight away (PATCH /api/admin/members). */
export default function MembersTable({ initialMembers, actorId, actorRole }) {
  const canSetPasswords = actorRole === "admin";
  const [passwordFor, setPasswordFor] = useState(null); // member id with the form open
  const [members, setMembers] = useState(initialMembers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [messages, setMessages] = useState({}); // id -> { text, error }
  const [busyId, setBusyId] = useState(null);

  async function save(member, changes) {
    setBusyId(member.id);
    setMessages((m) => ({ ...m, [member.id]: null }));
    try {
      const res = await fetch("/api/admin/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: member.id, ...changes }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "حدث خطأ. حاول مرة أخرى");
      setMembers((list) => list.map((item) => (item.id === member.id ? { ...item, ...changes } : item)));
      setMessages((m) => ({ ...m, [member.id]: { text: "تم الحفظ" } }));
    } catch (err) {
      setMessages((m) => ({ ...m, [member.id]: { text: err.message, error: true } }));
    }
    setBusyId(null);
  }

  const query = search.trim().toLowerCase();
  const visible = members.filter((member) => {
    if (roleFilter !== "all" && member.role !== roleFilter) return false;
    return !query || (member.fullName + " " + member.email).toLowerCase().includes(query);
  });

  return (
    <div>
      <div className="team-toolbar">
        <input
          className="team-input team-search"
          type="search"
          placeholder="بحث بالاسم أو البريد"
          aria-label="بحث"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select className="team-input" aria-label="الصلاحية" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
          <option value="all">كل الصلاحيات</option>
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
            </option>
          ))}
        </select>
      </div>

      {visible.length === 0 ? (
        <p className="team-empty">لا يوجد أعضاء مطابقون.</p>
      ) : (
        <div className="member-list" role="list">
          <div className="member-head" aria-hidden="true">
            <span>العضو</span>
            <span>آخر دخول</span>
            <span>الصلاحية</span>
            <span>الحالة</span>
          </div>
          {visible.map((member) => {
            const locked = !canManageRole(actorRole, member.role);
            const disabled = locked || busyId === member.id;
            const message = messages[member.id];
            // A زائر with an active account is waiting for someone to give them a role.
            const waiting = member.role === "visitor" && member.isActive;
            return (
              <article
                className={"member-card" + (member.isActive ? "" : " is-inactive") + (waiting ? " is-waiting" : "")}
                key={member.id}
                role="listitem"
              >
                <div className="member-info">
                  <span className="member-avatar" aria-hidden="true">
                    {member.fullName.trim().charAt(0)}
                  </span>
                  <div className="member-names">
                    <h3>
                      {member.fullName}
                      {member.id === actorId && <span className="member-you"> (أنت)</span>}
                      {waiting && <span className="member-waiting">بانتظار الصلاحية</span>}
                    </h3>
                    <p className="member-email">
                      <span dir="ltr">{member.email}</span>
                    </p>
                  </div>
                </div>
                <p className="member-meta">
                  {member.lastLogin ? (
                    <>
                      <span className="member-meta-label">آخر دخول: </span>
                      {member.lastLogin}
                    </>
                  ) : (
                    "لم يسجّل الدخول بعد"
                  )}
                </p>

                <div className="member-controls">
                  <label className="member-role">
                    <span>الصلاحية</span>
                    <select
                      className="team-input"
                      value={member.role}
                      disabled={disabled}
                      onChange={(event) => save(member, { role: event.target.value })}
                    >
                      {ROLES.map((role) => (
                        <option key={role} value={role} disabled={!canManageRole(actorRole, member.role, role)}>
                          {ROLE_LABELS[role]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="team-check">
                    <input
                      type="checkbox"
                      checked={member.isActive}
                      disabled={disabled || member.id === actorId}
                      onChange={(event) => save(member, { isActive: event.target.checked })}
                    />
                    مفعّل
                  </label>
                </div>

                {(locked || message?.text) && (
                  <p className={"member-message" + (message?.error ? " is-error" : "")} role="status">
                    {locked ? "لا يمكنك تعديل حساب بصلاحية أعلى من صلاحيتك" : message.text}
                  </p>
                )}

                {canSetPasswords &&
                  (passwordFor === member.id ? (
                    <PasswordForm
                      member={member}
                      onDone={(cancelled) => {
                        setPasswordFor(null);
                        if (!cancelled) setMessages((m) => ({ ...m, [member.id]: { text: "تم تغيير كلمة المرور" } }));
                      }}
                    />
                  ) : (
                    <button
                      className="member-password-link"
                      type="button"
                      onClick={() => {
                        setPasswordFor(member.id);
                        setMessages((m) => ({ ...m, [member.id]: null }));
                      }}
                    >
                      تغيير كلمة المرور
                    </button>
                  ))}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
