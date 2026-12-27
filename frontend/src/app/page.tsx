"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import Link from "next/link";
import Background from "@/components/Background";

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="page flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "var(--accent)", borderTopColor: "transparent" }} />
      </div>
    );
  }

  return (
    <div className="page flex flex-col items-center justify-center px-4">
      <Background />
      <div className="relative z-10 text-center max-w-lg">
        <div
          className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold mb-6"
          style={{ background: "color-mix(in srgb, var(--accent) 12%, transparent)", color: "var(--accent)" }}
        >
          Full-stack portfolio project
        </div>
        <h1 className="text-5xl font-extrabold tracking-tight mb-4" style={{ color: "var(--text)" }}>
          Task<span style={{ color: "var(--accent)" }}>Flow</span>
        </h1>
        <p className="text-base mb-10 leading-relaxed" style={{ color: "var(--text-muted)" }}>
          Organize projects and tasks with a clean, modern interface.
          Built with Django REST Framework &amp; Next.js.
        </p>
        <div className="flex gap-3 justify-center">
          <Link href="/login" className="btn-primary px-7 py-3">
            Log in
          </Link>
          <Link
            href="/register"
            className="rounded-xl px-7 py-3 text-sm font-semibold border transition-all duration-200"
            style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
          >
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
}
