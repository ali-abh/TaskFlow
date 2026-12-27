"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { register as apiRegister } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast, parseApiError } from "@/contexts/ToastContext";
import Background from "@/components/Background";

export default function RegisterPage() {
  const { login, user } = useAuth();
  const { showError, showSuccess } = useToast();
  const router = useRouter();
  const [form, setForm] = useState({
    username: "", email: "", password: "", password_confirm: "", first_name: "", last_name: "",
  });
  const [loading, setLoading] = useState(false);

  if (user) {
    router.replace("/dashboard");
    return null;
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.password !== form.password_confirm) {
      showError("Passwords do not match", "Please enter the same password in both fields.");
      return;
    }
    setLoading(true);
    try {
      await apiRegister(form);
      showSuccess("Account created", "Logging you in…");
      await login(form.username, form.password);
      router.push("/dashboard");
    } catch (err: unknown) {
      const { title, message, details } = parseApiError(err);
      showError(title, message, details);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page flex items-center justify-center px-4 py-10">
      <Background />
      <div className="relative z-10 w-full max-w-md">
        <div className="card p-8">
          <div className="mb-6">
            <Link href="/" className="btn-back mb-4">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Home
            </Link>
            <h1 className="text-2xl font-bold" style={{ color: "var(--text)" }}>Create account</h1>
            <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>Start organizing with TaskFlow</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>First name</label>
                <input name="first_name" value={form.first_name} onChange={handleChange} className="input" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>Last name</label>
                <input name="last_name" value={form.last_name} onChange={handleChange} className="input" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>Username *</label>
              <input name="username" value={form.username} onChange={handleChange} required className="input" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>Email</label>
              <input name="email" type="email" value={form.email} onChange={handleChange} className="input" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>Password *</label>
              <input name="password" type="password" value={form.password} onChange={handleChange} required minLength={8} className="input" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>Confirm password *</label>
              <input name="password_confirm" type="password" value={form.password_confirm} onChange={handleChange} required className="input" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-1">
              {loading ? "Creating account…" : "Register"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm" style={{ color: "var(--text-muted)" }}>
            Already have an account?{" "}
            <Link href="/login" className="font-semibold" style={{ color: "var(--accent)" }}>Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
