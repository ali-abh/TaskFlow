"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import Background from "@/components/Background";
import Modal from "@/components/Modal";
import Select, { SelectOption } from "@/components/Select";
import { getProject, getTasks, createTask, updateTask, deleteTask } from "@/lib/api";
import { useToast, parseApiError } from "@/contexts/ToastContext";

interface Task {
  id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  due_date: string | null;
}

interface Project {
  id: number;
  name: string;
  description: string;
}

const STATUS_OPTIONS: SelectOption[] = [
  { value: "todo", label: "To Do", dot: "#94a3b8" },
  { value: "in_progress", label: "In Progress", dot: "#3b82f6" },
  { value: "done", label: "Done", dot: "#10b981" },
];

const PRIORITY_OPTIONS: SelectOption[] = [
  { value: "low", label: "Low", dot: "#94a3b8" },
  { value: "medium", label: "Medium", dot: "#f59e0b" },
  { value: "high", label: "High", dot: "#ef4444" },
];

export default function ProjectDetailPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { showError, showSuccess } = useToast();
  const params = useParams();
  const projectId = Number(params.id);

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("todo");
  const [priority, setPriority] = useState("medium");
  const [saving, setSaving] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [user, authLoading, router]);

  const load = async () => {
    try {
      const [projRes, tasksRes] = await Promise.all([
        getProject(projectId),
        getTasks({ project: projectId }),
      ]);
      setProject(projRes.data);
      setTasks(tasksRes.data.results || tasksRes.data);
    } catch {
      router.replace("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && projectId) load();
  }, [user, projectId]);

  const openCreate = () => {
    setEditTask(null);
    setTitle("");
    setDescription("");
    setStatus("todo");
    setPriority("medium");
    setModalOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditTask(task);
    setTitle(task.title);
    setDescription(task.description || "");
    setStatus(task.status);
    setPriority(task.priority);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      if (editTask) {
        await updateTask(editTask.id, {
          title: title.trim(),
          description: description.trim(),
          status,
          priority,
        });
      } else {
        await createTask({
          title: title.trim(),
          description: description.trim(),
          project: projectId,
          status,
          priority,
        });
      }
      setModalOpen(false);
      showSuccess(editTask ? "Task updated" : "Task created");
      await load();
    } catch (err: unknown) {
      const { title, message, details } = parseApiError(err);
      showError(title, message, details);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (task: Task, newStatus: string) => {
    try {
      await updateTask(task.id, { status: newStatus });
      await load();
    } catch (err: unknown) {
      const { title, message, details } = parseApiError(err);
      showError(title, message, details);
    }
  };

  const handlePriorityChange = async (task: Task, newPriority: string) => {
    try {
      await updateTask(task.id, { priority: newPriority });
      await load();
    } catch (err: unknown) {
      const { title, message, details } = parseApiError(err);
      showError(title, message, details);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this task?")) return;
    try {
      await deleteTask(id);
      showSuccess("Task deleted");
      await load();
    } catch (err: unknown) {
      const { title, message, details } = parseApiError(err);
      showError(title, message, details);
    }
  };

  const filtered = filterStatus === "all" ? tasks : tasks.filter((t) => t.status === filterStatus);

  const counts = {
    all: tasks.length,
    todo: tasks.filter((t) => t.status === "todo").length,
    in_progress: tasks.filter((t) => t.status === "in_progress").length,
    done: tasks.filter((t) => t.status === "done").length,
  };

  if (authLoading || loading || !project) {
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
        {/* Back + header */}
        <Link href="/dashboard" className="btn-back mb-5">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          All projects
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--text)" }}>{project.name}</h1>
            {project.description && (
              <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>{project.description}</p>
            )}
          </div>
          <button onClick={openCreate} className="btn-primary flex items-center gap-2 shrink-0">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Task
          </button>
        </div>

        {/* Status filter tabs */}
        <div className="flex gap-1 mb-6 p-1 rounded-xl w-fit" style={{ background: "var(--bg-elevated)" }}>
          {(["all", "todo", "in_progress", "done"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all"
              style={
                filterStatus === s
                  ? { background: "var(--bg-card)", color: "var(--accent)", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }
                  : { color: "var(--text-muted)" }
              }
            >
              {s === "all" ? "All" : s.replace("_", " ")}
              <span className="ml-1.5 opacity-60">{counts[s]}</span>
            </button>
          ))}
        </div>

        {/* Task list */}
        {filtered.length === 0 ? (
          <div className="card text-center py-16 border-dashed">
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              {filterStatus === "all" ? "No tasks yet. Create one to get started." : `No ${filterStatus.replace("_", " ")} tasks.`}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((t) => (
              <div key={t.id} className="card card-hover p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                {/* Title */}
                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => openEdit(t)}>
                  <p className={`text-sm font-medium ${t.status === "done" ? "line-through opacity-50" : ""}`} style={{ color: "var(--text)" }}>
                    {t.title}
                  </p>
                  {t.description && (
                    <p className="text-xs mt-0.5 truncate" style={{ color: "var(--text-subtle)" }}>{t.description}</p>
                  )}
                </div>

                {/* Status select */}
                <div className="w-full sm:w-36 shrink-0">
                  <Select
                    options={STATUS_OPTIONS}
                    value={t.status}
                    onChange={(v) => handleStatusChange(t, v)}
                  />
                </div>

                {/* Priority select */}
                <div className="w-full sm:w-28 shrink-0">
                  <Select
                    options={PRIORITY_OPTIONS}
                    value={t.priority}
                    onChange={(v) => handlePriorityChange(t, v)}
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => openEdit(t)} className="btn-ghost !p-2" title="Edit">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button onClick={() => handleDelete(t.id)} className="btn-ghost !p-2" title="Delete" style={{ color: "var(--text-subtle)" }}>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Create / Edit modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editTask ? "Edit Task" : "New Task"}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>Title *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required className="input" placeholder="What needs to be done?" autoFocus />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="input resize-none" placeholder="Optional details…" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>Status</label>
              <Select options={STATUS_OPTIONS} value={status} onChange={setStatus} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>Priority</label>
              <Select options={PRIORITY_OPTIONS} value={priority} onChange={setPriority} />
            </div>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-ghost flex-1 border" style={{ borderColor: "var(--border)" }}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? "Saving…" : editTask ? "Save changes" : "Create task"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
