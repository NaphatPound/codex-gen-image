"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AuditVerdict } from "@/lib/auditor-prompt";

type ReviewedItem = {
  filename: string;
  imageRelativePath: string;
  imageUrl: string;
  verdict: AuditVerdict;
  score: number;
  strengths: string[];
  issues: string[];
  suggestions: string[];
};

type GenState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; items: ReviewedItem[] }
  | { status: "error"; message: string; log?: string };

const MAX_IMAGES = 10;
const MAX_BYTES = 5 * 1024 * 1024;

export default function AuditorGenerator() {
  const [styleGuide, setStyleGuide] = useState(
    "Brand: Slow Tide café\nPalette: warm sand, deep navy, cream white\nTypography: friendly serif for headlines, clean sans for body\nMood: calm coastal morning, slightly nostalgic, never corporate or stiff\nMust have: visible warmth, natural light, organic textures (linen, ceramic, wood)\nMust NOT have: cold neon, sterile white, harsh contrast, generic stock photography vibe",
  );
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<GenState>({ status: "idle" });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const previews = useMemo(
    () => files.map((f) => ({ file: f, url: URL.createObjectURL(f) })),
    [files],
  );

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  function onPickFiles(picked: FileList | null) {
    setError(null);
    if (!picked) return;
    const arr = Array.from(picked);
    for (const f of arr) {
      if (!f.type.startsWith("image/")) {
        setError(`ไฟล์ "${f.name}" ไม่ใช่รูป`);
        return;
      }
      if (f.size > MAX_BYTES) {
        setError(`ไฟล์ "${f.name}" เกิน ${MAX_BYTES / 1024 / 1024} MB`);
        return;
      }
    }
    const next = [...files, ...arr].slice(0, MAX_IMAGES);
    setFiles(next);
  }

  function removeFile(idx: number) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  function clearAll() {
    setFiles([]);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (
      state.status === "loading" ||
      !styleGuide.trim() ||
      files.length === 0
    ) {
      return;
    }

    setState({ status: "loading" });
    try {
      const fd = new FormData();
      fd.append("styleGuide", styleGuide);
      for (const f of files) fd.append("images", f);
      const res = await fetch("/api/auditor", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setState({
          status: "error",
          message: data?.error ?? "Audit failed",
          log: data?.log,
        });
        return;
      }
      setState({ status: "success", items: data.items });
    } catch (err) {
      setState({
        status: "error",
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          Brand Style Auditor
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          อัปโหลดรูป + ใส่ style guide → Codex ตรวจทุกใบเทียบกับ guide
          แล้วบอกว่าใบไหน on-brand / off-brand พร้อมระบุ issue และข้อเสนอแก้
          (ไม่ generate รูปใหม่)
        </p>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Style guide
          </label>
          <textarea
            value={styleGuide}
            onChange={(e) => setStyleGuide(e.target.value)}
            rows={8}
            maxLength={4000}
            disabled={state.status === "loading"}
            className="w-full resize-y rounded-lg border border-zinc-300 bg-white p-3 font-mono text-xs shadow-sm outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
          />
          <span className="mt-1 block text-right text-xs text-zinc-500">
            {styleGuide.length} / 4000
          </span>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            รูปที่จะตรวจ (สูงสุด {MAX_IMAGES} รูป, ไฟล์ละ ≤ 5 MB)
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <label
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 ${
                state.status === "loading" ? "cursor-not-allowed opacity-50" : ""
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                disabled={state.status === "loading"}
                onChange={(e) => onPickFiles(e.target.files)}
                className="hidden"
              />
              + เพิ่มรูป
            </label>
            {files.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                disabled={state.status === "loading"}
                className="text-xs font-medium text-red-600 hover:text-red-700 disabled:opacity-50 dark:text-red-400"
              >
                ลบทั้งหมด
              </button>
            )}
            <span className="text-xs text-zinc-500">
              {files.length} / {MAX_IMAGES}
            </span>
          </div>

          {previews.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {previews.map((p, idx) => (
                <div
                  key={`${p.file.name}-${idx}`}
                  className="relative overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.url}
                    alt={p.file.name}
                    className="h-32 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    disabled={state.status === "loading"}
                    className="absolute right-1 top-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white disabled:opacity-50"
                  >
                    ลบ
                  </button>
                  <p className="truncate p-1 text-[10px] text-zinc-500">
                    {p.file.name}
                  </p>
                </div>
              ))}
            </div>
          )}

          {error && (
            <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={
              state.status === "loading" ||
              !styleGuide.trim() ||
              files.length === 0
            }
            className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            {state.status === "loading" ? "กำลังตรวจ..." : "Audit"}
          </button>
        </div>
      </form>

      {state.status === "loading" && (
        <div className="flex items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-8 text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/40">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-700 dark:border-t-zinc-200" />
          <p>Codex กำลังตรวจรูปทุกใบเทียบกับ style guide...</p>
        </div>
      )}

      {state.status === "error" && (
        <div className="space-y-2 rounded-xl border border-red-300 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/40">
          <p className="text-sm font-medium text-red-700 dark:text-red-300">
            Audit ล้มเหลว: {state.message}
          </p>
          {state.log && (
            <details className="text-xs">
              <summary className="cursor-pointer text-zinc-500">
                ดู log จาก codex
              </summary>
              <pre className="mt-2 max-h-72 overflow-auto rounded-md bg-zinc-100 p-3 text-xs dark:bg-zinc-900">
                {state.log}
              </pre>
            </details>
          )}
        </div>
      )}

      {state.status === "success" && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {state.items.map((item) => (
            <ItemCard key={item.filename} item={item} />
          ))}
        </section>
      )}
    </div>
  );
}

function ItemCard({ item }: { item: ReviewedItem }) {
  const verdictStyles: Record<AuditVerdict, string> = {
    "on-brand":
      "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300",
    "off-brand":
      "border-red-300 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300",
    borderline:
      "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300",
  };
  return (
    <article className="grid grid-cols-[1fr_2fr] gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/40">
      <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.imageUrl}
          alt={item.filename}
          className="h-full w-full object-cover"
        />
      </div>
      <div className="flex flex-col gap-2">
        <header className="flex items-center justify-between gap-2">
          <span
            className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${verdictStyles[item.verdict]}`}
          >
            {item.verdict}
          </span>
          <span className="text-xs font-mono text-zinc-500">
            {item.score} / 100
          </span>
        </header>
        <p className="truncate text-[11px] text-zinc-500">{item.filename}</p>

        {item.strengths.length > 0 && (
          <BulletGroup
            label="Strengths"
            items={item.strengths}
            tone="emerald"
          />
        )}
        {item.issues.length > 0 && (
          <BulletGroup label="Issues" items={item.issues} tone="red" />
        )}
        {item.suggestions.length > 0 && (
          <BulletGroup
            label="Suggestions"
            items={item.suggestions}
            tone="zinc"
          />
        )}
      </div>
    </article>
  );
}

function BulletGroup({
  label,
  items,
  tone,
}: {
  label: string;
  items: string[];
  tone: "emerald" | "red" | "zinc";
}) {
  const toneClass: Record<typeof tone, string> = {
    emerald: "text-emerald-700 dark:text-emerald-400",
    red: "text-red-700 dark:text-red-400",
    zinc: "text-zinc-700 dark:text-zinc-400",
  };
  return (
    <div>
      <p
        className={`text-[11px] uppercase tracking-wide ${toneClass[tone]}`}
      >
        {label}
      </p>
      <ul className="ml-4 list-disc text-xs text-zinc-700 dark:text-zinc-300">
        {items.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ul>
    </div>
  );
}
