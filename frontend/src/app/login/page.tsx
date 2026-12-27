"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useToast, parseApiError } from "@/contexts/ToastContext";
import Background from "@/components/Background";

export default function LoginPage() {
  const { login, user } = useAuth();
  const { showError } = useToast();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) {
    router.replace("/dashboard");
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(username, password);
      router.push("/dashboard");
    } catch (err: unknown) {
      const { title, message, details } = parseApiError(err);
      showError(title || "Login failed", message || "Invalid username or password.", details);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page flex items-center justify-center px-4">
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
            <h1 className="text-2xl font-bold" style={{ color: "var(--text)" }}>Welcome back</h1>
            <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>Log in to continue to TaskFlow</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>Username</label>
              <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} required className="input" autoComplete="username" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="input" autoComplete="current-password" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-2">
              {loading ? "Logging in…" : "Log in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm" style={{ color: "var(--text-muted)" }}>
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-semibold" style={{ color: "var(--accent)" }}>Register</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
