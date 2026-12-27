"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth, User } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import Background from "@/components/Background";
import Modal from "@/components/Modal";
import { getUsers, updateUser, deleteUser, toggleUserActive } from "@/lib/api";
import { useToast, parseApiError } from "@/contexts/ToastContext";

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { showError, showSuccess } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterActive, setFilterActive] = useState<"all" | "true" | "false">("all");
  const [editUser, setEditUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState({ first_name: "", last_name: "", email: "", is_staff: false });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading) {
      if (!user) router.replace("/login");
      else if (!user.is_staff) router.replace("/dashboard");
    }
  }, [user, authLoading, router]);

  const load = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search.trim()) params.search = search.trim();
      if (filterActive !== "all") params.is_active = filterActive;
      const { data } = await getUsers(params);
      setUsers(data.results || data);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.is_staff) load();
  }, [user, filterActive]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    load();
  };

  const handleToggle = async (u: User) => {
    if (u.id === user?.id) {
      showError("Not allowed", "You cannot deactivate yourself.");
      return;
    }
    try {
      await toggleUserActive(u.id);
      showSuccess("User status updated");
      await load();
    } catch (err: unknown) {
      const { title, message, details } = parseApiError(err);
      showError(title, message, details);
    }
  };

  const handleDelete = async (u: User) => {
    if (u.id === user?.id) {
      showError("Not allowed", "You cannot delete yourself.");
      return;
    }
    if (!confirm(`Delete user "${u.username}" permanently?`)) return;
    try {
      await deleteUser(u.id);
      showSuccess("User deleted");
      await load();
    } catch (err: unknown) {
      const { title, message, details } = parseApiError(err);
      showError(title, message, details);
    }
  };

  const openEdit = (u: User) => {
    setEditUser(u);
    setEditForm({
      first_name: u.first_name || "",
      last_name: u.last_name || "",
      email: u.email || "",
      is_staff: u.is_staff,
    });
    setError("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    setSaving(true);
    setError("");
    try {
      await updateUser(editUser.id, editForm);
      setEditUser(null);
      showSuccess("User updated");
      await load();
    } catch (err: unknown) {
      const { title, message, details } = parseApiError(err);
      showError(title, message, details);
      setError(title);
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !user?.is_staff) {
    return (
      <div className="page flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 animate-spin" style={{ borderColor: "var(--accent)", borderTopColor: "transparent" }} />
      </div>
    );
  }

  return (
    <div className="page">
      <Background />
      <Navbar />
      <main className="relative z-10 max-w-5xl mx-auto px-4 py-8">
        <Link href="/dashboard" className="btn-back mb-5">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to projects
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--text)" }}>Account management</h1>
            <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
              {users.length} user{users.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search username, email, name…"
              className="input flex-1"
            />
            <button type="submit" className="btn-primary shrink-0">Search</button>
          </form>
          <div className="flex gap-1 p-1 rounded-xl" style={{ background: "var(--bg-elevated)" }}>
            {(["all", "true", "false"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilterActive(f)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                style={
                  filterActive === f
                    ? { background: "var(--bg-card)", color: "var(--accent)", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }
                    : { color: "var(--text-muted)" }
                }
              >
                {f === "all" ? "All" : f === "true" ? "Active" : "Inactive"}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-sm" style={{ color: "var(--text-muted)" }}>Loading users…</div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center text-sm" style={{ color: "var(--text-muted)" }}>No users found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border)" }}>
                    {["User", "Email", "Role", "Status", "Joined", "Actions"].map((h) => (
                      <th key={h} className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wider" style={{ color: "var(--text-subtle)" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} style={{ borderBottom: "1px solid var(--border)" }} className="hover:bg-[color-mix(in_srgb,var(--accent)_4%,transparent)]">
                      <td className="px-4 py-3">
                        <div className="font-medium" style={{ color: "var(--text)" }}>
                          {u.first_name || u.last_name ? `${u.first_name} ${u.last_name}`.trim() : u.username}
                        </div>
                        <div className="text-xs" style={{ color: "var(--text-subtle)" }}>@{u.username}</div>
                      </td>
                      <td className="px-4 py-3" style={{ color: "var(--text-muted)" }}>{u.email || "—"}</td>
                      <td className="px-4 py-3">
                        {u.is_staff ? (
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded"
                            style={{ background: "color-mix(in srgb, var(--accent) 15%, transparent)", color: "var(--accent)" }}>
                            Staff
                          </span>
                        ) : (
                          <span className="text-xs" style={{ color: "var(--text-subtle)" }}>User</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="inline-flex items-center gap-1.5 text-xs font-semibold"
                          style={{ color: u.is_active ? "#10b981" : "#ef4444" }}
                        >
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background: "currentColor" }} />
                          {u.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs" style={{ color: "var(--text-subtle)" }}>
                        {u.date_joined ? new Date(u.date_joined).toLocaleDateString() : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEdit(u)} className="btn-ghost !p-1.5 text-xs" title="Edit">
                            Edit
                          </button>
                          <button
                            onClick={() => handleToggle(u)}
                            className="btn-ghost !p-1.5 text-xs"
                            title={u.is_active ? "Deactivate" : "Activate"}
                            disabled={u.id === user.id}
                          >
                            {u.is_active ? "Disable" : "Enable"}
                          </button>
                          <button
                            onClick={() => handleDelete(u)}
                            className="btn-ghost !p-1.5 text-xs"
                            style={{ color: "#ef4444" }}
                            disabled={u.id === user.id}
                            title="Delete"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <Modal open={!!editUser} onClose={() => setEditUser(null)} title={`Edit @${editUser?.username || ""}`}>
        {error && (
          <div className="mb-4 text-sm rounded-xl px-3.5 py-2.5 border"
            style={{ color: "#e11d48", background: "color-mix(in srgb, #e11d48 8%, transparent)", borderColor: "color-mix(in srgb, #e11d48 20%, transparent)" }}>
            {error}
          </div>
        )}
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>First name</label>
              <input className="input" value={editForm.first_name} onChange={(e) => setEditForm((f) => ({ ...f, first_name: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>Last name</label>
              <input className="input" value={editForm.last_name} onChange={(e) => setEditForm((f) => ({ ...f, last_name: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>Email</label>
            <input type="email" className="input" value={editForm.email} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))} />
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: "var(--text)" }}>
            <input
              type="checkbox"
              checked={editForm.is_staff}
              onChange={(e) => setEditForm((f) => ({ ...f, is_staff: e.target.checked }))}
              className="rounded"
            />
            Staff access
          </label>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={() => setEditUser(null)} className="btn-ghost flex-1 border" style={{ borderColor: "var(--border)" }}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
