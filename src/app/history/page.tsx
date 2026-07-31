"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

interface Project {
  id: string;
  project_name: string;
  project_type: string;
  status: string;
  duration_seconds: number | null;
  language: string;
  video_size_mb: number | null;
  created_at: string;
  metadata: {
    captions?: { index: number; start: number; end: number; text: string }[];
    detectedLanguage?: string;
    targetLanguage?: string;
    captionCount?: number;
  } | null;
}

export default function HistoryPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/projects");
      if (!res.ok) {
        if (res.status === 401) {
          setError("Please sign in to view your history");
          return;
        }
        throw new Error("Failed to fetch");
      }
      const data = await res.json();
      setProjects(data.data || []);
    } catch (err) {
      setError("Failed to load history");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const deleteProject = async (id: string) => {
    if (!confirm("Delete this project? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/projects?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== id));
      }
    } catch (err) {
      console.error("Delete failed:", err);
    } finally {
      setDeletingId(null);
    }
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return "—";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });
  };

  const getLanguageLabel = (lang: string) => {
    const labels: Record<string, string> = {
      roman_urdu: "Roman Urdu",
      english: "English",
      urdu: "Urdu",
      hindi: "Hindi",
      arabic: "Arabic",
      spanish: "Spanish",
      french: "French",
    };
    return labels[lang] || lang.charAt(0).toUpperCase() + lang.slice(1);
  };

  const downloadSRT = (project: Project) => {
    const captions = project.metadata?.captions;
    if (!captions?.length) return;

    let srt = "";
    captions.forEach((cap, i) => {
      const startH = Math.floor(cap.start / 3600);
      const startM = Math.floor((cap.start % 3600) / 60);
      const startS = Math.floor(cap.start % 60);
      const startMs = Math.round((cap.start % 1) * 1000);
      const endH = Math.floor(cap.end / 3600);
      const endM = Math.floor((cap.end % 3600) / 60);
      const endS = Math.floor(cap.end % 60);
      const endMs = Math.round((cap.end % 1) * 1000);

      srt += `${i + 1}\n`;
      srt += `${String(startH).padStart(2, "0")}:${String(startM).padStart(2, "0")}:${String(startS).padStart(2, "0")},${String(startMs).padStart(3, "0")}`;
      srt += ` --> `;
      srt += `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}:${String(endS).padStart(2, "0")},${String(endMs).padStart(3, "0")}`;
      srt += `\n${cap.text}\n\n`;
    });

    const blob = new Blob([srt], { type: "text/srt" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.project_name || "captions"}.srt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <SiteHeader />

      <main className="mx-auto min-h-screen max-w-[900px] px-5 pb-20 pt-[100px]">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1
              className="text-[32px] text-[var(--ink-800)]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              Caption History
            </h1>
            <p className="mt-1 text-[14px] text-[var(--ink-400)]">
              Your previously generated captions
            </p>
          </div>
          <Link
            href="/caption"
            className="flex items-center gap-2 rounded-xl bg-[var(--ink-800)] px-5 py-2.5 text-[13px] font-medium text-white transition-all hover:bg-[var(--ink-900)] hover:shadow-lg"
          >
            <svg className="size-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            New Caption
          </Link>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="size-8 animate-spin rounded-full border-2 border-[var(--ink-200)] border-t-[var(--ink-600)]" />
            <p className="mt-3 text-[14px] text-[var(--ink-400)]">
              Loading history...
            </p>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="flex size-12 items-center justify-center rounded-full bg-red-50">
              <svg className="size-6 text-red-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
              </svg>
            </div>
            <p className="mt-3 text-[14px] text-[var(--ink-500)]">{error}</p>
            <Link
              href="/sign-in"
              className="mt-4 rounded-lg bg-[var(--ink-800)] px-4 py-2 text-[13px] font-medium text-white"
            >
              Sign In
            </Link>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && projects.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-[var(--ink-50)]">
              <svg className="size-8 text-[var(--ink-300)]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" />
              </svg>
            </div>
            <h3 className="mt-4 text-[16px] font-medium text-[var(--ink-700)]">
              No captions yet
            </h3>
            <p className="mt-1 text-[13px] text-[var(--ink-400)]">
              Generate your first captions to see them here
            </p>
            <Link
              href="/caption"
              className="mt-5 rounded-xl bg-[var(--ink-800)] px-6 py-2.5 text-[13px] font-medium text-white transition-all hover:bg-[var(--ink-900)]"
            >
              Get Started
            </Link>
          </div>
        )}

        {/* Project list */}
        {!loading && !error && projects.length > 0 && (
          <div className="flex flex-col gap-3">
            {projects.map((project) => {
              const isExpanded = expandedId === project.id;
              const captionCount = project.metadata?.captionCount || project.metadata?.captions?.length || 0;

              return (
                <div
                  key={project.id}
                  className="overflow-hidden rounded-2xl border border-[var(--ink-100)] bg-white transition-all hover:border-[var(--ink-200)] hover:shadow-sm"
                >
                  {/* Main row */}
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : project.id)}
                    className="flex w-full items-center gap-4 px-5 py-4 text-left"
                  >
                    {/* Icon */}
                    <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                      project.status === "completed"
                        ? "bg-emerald-50 text-emerald-600"
                        : project.status === "processing"
                        ? "bg-amber-50 text-amber-600"
                        : "bg-[var(--ink-50)] text-[var(--ink-400)]"
                    }`}>
                      <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" />
                      </svg>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-[14px] font-medium text-[var(--ink-800)]">
                        {project.project_name || "Untitled"}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-400)]">
                        <span>{formatDate(project.created_at)}</span>
                        <span>·</span>
                        <span>{formatDuration(project.duration_seconds)}</span>
                        <span>·</span>
                        <span>{captionCount} captions</span>
                        <span>·</span>
                        <span>{getLanguageLabel(project.metadata?.targetLanguage || project.language)}</span>
                      </div>
                    </div>

                    {/* Status badge */}
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium ${
                      project.status === "completed"
                        ? "bg-emerald-50 text-emerald-700"
                        : project.status === "processing"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-[var(--ink-50)] text-[var(--ink-500)]"
                    }`}>
                      {project.status}
                    </span>

                    {/* Expand chevron */}
                    <svg
                      className={`size-4 shrink-0 text-[var(--ink-300)] transition-transform ${isExpanded ? "rotate-180" : ""}`}
                      fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                    </svg>
                  </button>

                  {/* Expanded content */}
                  {isExpanded && (
                    <div className="border-t border-[var(--ink-100)] bg-[rgb(248,250,251)] px-5 py-4">
                      {/* Actions */}
                      <div className="mb-4 flex items-center gap-2">
                        {project.metadata?.captions && (
                          <button
                            onClick={() => downloadSRT(project)}
                            className="flex items-center gap-1.5 rounded-lg bg-[var(--ink-800)] px-3 py-1.5 text-[11px] font-medium text-white transition-all hover:bg-[var(--ink-900)]"
                          >
                            <svg className="size-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                            </svg>
                            Download SRT
                          </button>
                        )}
                        <button
                          onClick={() => deleteProject(project.id)}
                          disabled={deletingId === project.id}
                          className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-[11px] font-medium text-red-600 transition-all hover:bg-red-50 disabled:opacity-50"
                        >
                          {deletingId === project.id ? (
                            <div className="size-3 animate-spin rounded-full border border-red-300 border-t-red-600" />
                          ) : (
                            <svg className="size-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                            </svg>
                          )}
                          Delete
                        </button>
                      </div>

                      {/* Caption list */}
                      {project.metadata?.captions && project.metadata.captions.length > 0 ? (
                        <div className="max-h-[300px] overflow-y-auto rounded-xl border border-[var(--ink-100)] bg-white" style={{ scrollbarWidth: "thin" }}>
                          {project.metadata.captions.slice(0, 50).map((cap, i) => (
                            <div
                              key={i}
                              className="flex items-start gap-3 border-b border-[var(--ink-50)] px-4 py-2.5 last:border-0"
                            >
                              <span className="shrink-0 font-mono text-[10px] text-[var(--ink-400)] pt-0.5">
                                {formatTimestamp(cap.start)} → {formatTimestamp(cap.end)}
                              </span>
                              <span className="text-[13px] text-[var(--ink-700)]">
                                {cap.text}
                              </span>
                            </div>
                          ))}
                          {project.metadata.captions.length > 50 && (
                            <div className="px-4 py-2 text-center text-[11px] text-[var(--ink-400)]">
                              +{project.metadata.captions.length - 50} more captions
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-[13px] text-[var(--ink-400)]">
                          No captions stored for this project
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}

function formatTimestamp(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
