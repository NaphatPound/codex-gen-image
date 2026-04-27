"use client";

import { useEffect, useState } from "react";
import { loadSettings, subscribeSettings } from "@/lib/settings";

type SceneRunStatus = "pending" | "loading" | "done" | "error";

type SaveStatus = "idle" | "saving" | "saved" | "error" | "skipped";

type Scene = {
  index: number;
  title: string;
  description: string;
  imagePrompt: string;
  runStatus: SceneRunStatus;
  imageUrl?: string;
  errorMessage?: string;
  errorLog?: string;
};

type PlanStatus = "idle" | "planning" | "ready" | "error";

type PlanResponse = {
  storyboardId: string;
  title: string;
  enhancedPrompt: string;
  scenes: {
    index: number;
    title: string;
    description: string;
    imagePrompt: string;
  }[];
};

const MIN_SCENES = 1;
const MAX_SCENES = 12;

export default function StoryboardGenerator() {
  const [prompt, setPrompt] = useState("");
  const [sceneCount, setSceneCount] = useState(3);

  const [planStatus, setPlanStatus] = useState<PlanStatus>("idle");
  const [planError, setPlanError] = useState<string | null>(null);
  const [planLog, setPlanLog] = useState<string | null>(null);

  const [storyboardId, setStoryboardId] = useState<string | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [enhancedPrompt, setEnhancedPrompt] = useState<string | null>(null);
  const [scenes, setScenes] = useState<Scene[]>([]);

  const [isGeneratingImages, setIsGeneratingImages] = useState(false);

  const [saveFolder, setSaveFolder] = useState("");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [savedFolder, setSavedFolder] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setSaveFolder(loadSettings().storyboardSaveFolder);
    return subscribeSettings((s) => setSaveFolder(s.storyboardSaveFolder));
  }, []);

  async function autoSave(id: string) {
    const folder = loadSettings().storyboardSaveFolder.trim();
    if (!folder) {
      setSaveStatus("skipped");
      return;
    }
    setSaveStatus("saving");
    setSaveError(null);
    setSavedFolder(null);
    try {
      const res = await fetch("/api/storyboard/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storyboardId: id, destinationFolder: folder }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveStatus("error");
        setSaveError(data?.error ?? "Save failed");
        return;
      }
      setSavedFolder(data.savedFolder);
      setSaveStatus("saved");
    } catch (err) {
      setSaveStatus("error");
      setSaveError(err instanceof Error ? err.message : "Unknown error");
    }
  }

  async function handlePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || planStatus === "planning") return;

    setPlanStatus("planning");
    setPlanError(null);
    setPlanLog(null);
    setScenes([]);
    setStoryboardId(null);
    setTitle(null);
    setEnhancedPrompt(null);
    setSaveStatus("idle");
    setSavedFolder(null);
    setSaveError(null);

    try {
      const res = await fetch("/api/storyboard/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, sceneCount }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPlanStatus("error");
        setPlanError(data?.error ?? "Plan generation failed");
        setPlanLog(data?.log ?? null);
        return;
      }
      const plan = data as PlanResponse;
      setStoryboardId(plan.storyboardId);
      setTitle(plan.title);
      setEnhancedPrompt(plan.enhancedPrompt);
      setScenes(
        plan.scenes.map((s) => ({
          index: s.index,
          title: s.title,
          description: s.description,
          imagePrompt: s.imagePrompt,
          runStatus: "pending" as const,
        })),
      );
      setPlanStatus("ready");
    } catch (err) {
      setPlanStatus("error");
      setPlanError(err instanceof Error ? err.message : "Unknown error");
    }
  }

  function updateScene(index: number, patch: Partial<Scene>) {
    setScenes((prev) =>
      prev.map((s) => (s.index === index ? { ...s, ...patch } : s)),
    );
  }

  async function handleGenerateImages() {
    if (!storyboardId || scenes.length === 0 || isGeneratingImages) return;

    setIsGeneratingImages(true);
    setSaveStatus("idle");
    setSavedFolder(null);
    setSaveError(null);
    setScenes((prev) =>
      prev.map((s) => ({
        ...s,
        runStatus: "loading",
        errorMessage: undefined,
        errorLog: undefined,
        imageUrl: undefined,
      })),
    );

    const sceneSnapshots = scenes.map((s) => ({
      index: s.index,
      imagePrompt: s.imagePrompt,
    }));

    let successCount = 0;
    await Promise.allSettled(
      sceneSnapshots.map(async ({ index, imagePrompt }) => {
        try {
          const res = await fetch("/api/storyboard/scene", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              storyboardId,
              sceneIndex: index,
              imagePrompt,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            updateScene(index, {
              runStatus: "error",
              errorMessage: data?.error ?? "Generation failed",
              errorLog: data?.log,
            });
            return;
          }
          updateScene(index, {
            runStatus: "done",
            imageUrl: data.imageUrl,
          });
          successCount += 1;
        } catch (err) {
          updateScene(index, {
            runStatus: "error",
            errorMessage:
              err instanceof Error ? err.message : "Unknown error",
          });
        }
      }),
    );

    setIsGeneratingImages(false);

    if (successCount > 0) {
      void autoSave(storyboardId);
    }
  }

  const planning = planStatus === "planning";
  const hasPlan = planStatus === "ready" && scenes.length > 0;

  return (
    <div className="flex flex-col gap-8">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          สร้าง Storyboard
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          พิมพ์เรื่องราวที่อยากเล่า เลือกจำนวนฉาก แล้วให้ Codex
          ช่วยวางแผนแต่ละฉากก่อนสร้างรูปภาพ
        </p>
      </header>

      <form onSubmit={handlePlan} className="flex flex-col gap-3">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="เช่น: เด็กผู้ชายตามหาแมวของเขาในตลาดนัดยามเย็น สไตล์การ์ตูนญี่ปุ่นอบอุ่น"
          rows={4}
          maxLength={2000}
          disabled={planning}
          className="w-full resize-y rounded-lg border border-zinc-300 bg-white p-3 text-sm shadow-sm outline-none transition-colors focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <label
              htmlFor="sceneCount"
              className="text-sm text-zinc-700 dark:text-zinc-300"
            >
              จำนวนฉาก
            </label>
            <input
              id="sceneCount"
              type="number"
              min={MIN_SCENES}
              max={MAX_SCENES}
              value={sceneCount}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n)) {
                  setSceneCount(
                    Math.max(MIN_SCENES, Math.min(MAX_SCENES, Math.round(n))),
                  );
                }
              }}
              disabled={planning}
              className="w-20 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm shadow-sm outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
            />
            <span className="text-xs text-zinc-500">
              ({MIN_SCENES}-{MAX_SCENES}, Codex อาจปรับให้เหมาะสม)
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-500">
              {prompt.length} / 2000
            </span>
            <button
              type="submit"
              disabled={planning || !prompt.trim()}
              className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              {planning ? "กำลังวางแผน..." : "วางแผน Storyboard"}
            </button>
          </div>
        </div>
      </form>

      {planning && (
        <div className="flex items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-8 text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/40">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-700 dark:border-t-zinc-200" />
          <p>Codex กำลังคิดบทและวางแผนแต่ละฉาก...</p>
        </div>
      )}

      {planStatus === "error" && (
        <div className="space-y-2 rounded-xl border border-red-300 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/40">
          <p className="text-sm font-medium text-red-700 dark:text-red-300">
            วางแผนไม่สำเร็จ: {planError}
          </p>
          {planLog && (
            <details className="text-xs">
              <summary className="cursor-pointer text-zinc-500">
                ดู log จาก codex
              </summary>
              <pre className="mt-2 max-h-72 overflow-auto rounded-md bg-zinc-100 p-3 text-xs dark:bg-zinc-900">
                {planLog}
              </pre>
            </details>
          )}
        </div>
      )}

      {hasPlan && (
        <section className="flex flex-col gap-5">
          {(title || enhancedPrompt) && (
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
              {title && (
                <h3 className="text-lg font-semibold tracking-tight">
                  {title}
                </h3>
              )}
              {enhancedPrompt && (
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  {enhancedPrompt}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              ตรวจสอบและแก้ไขข้อความของแต่ละฉากได้
              จากนั้นกด &ldquo;สร้างรูปภาพ&rdquo; เพื่อให้ Codex
              วาดรูปทุกฉากพร้อมกัน
            </p>
            <button
              type="button"
              onClick={handleGenerateImages}
              disabled={isGeneratingImages}
              className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              {isGeneratingImages
                ? "กำลังสร้างรูปภาพ..."
                : scenes.some((s) => s.runStatus === "done")
                  ? "สร้างรูปภาพอีกครั้ง"
                  : "สร้างรูปภาพ"}
            </button>
          </div>

          <SaveStatusBanner
            status={saveStatus}
            saveFolder={saveFolder}
            savedFolder={savedFolder}
            error={saveError}
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {scenes.map((scene) => (
              <SceneCard
                key={scene.index}
                scene={scene}
                disabled={isGeneratingImages}
                onChange={(patch) => updateScene(scene.index, patch)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function SceneCard({
  scene,
  disabled,
  onChange,
}: {
  scene: Scene;
  disabled: boolean;
  onChange: (patch: Partial<Scene>) => void;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/40">
      <header className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-zinc-500">
          ฉากที่ {scene.index}
        </span>
        <SceneStatusBadge status={scene.runStatus} />
      </header>

      <input
        type="text"
        value={scene.title}
        onChange={(e) => onChange({ title: e.target.value })}
        disabled={disabled}
        className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm font-semibold outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
      />

      <label className="flex flex-col gap-1 text-xs text-zinc-500">
        คำอธิบายฉาก
        <textarea
          value={scene.description}
          onChange={(e) => onChange({ description: e.target.value })}
          rows={2}
          disabled={disabled}
          className="w-full resize-y rounded-md border border-zinc-300 bg-white p-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </label>

      <label className="flex flex-col gap-1 text-xs text-zinc-500">
        Image prompt (ภาษาอังกฤษ ใช้สำหรับสร้างรูป)
        <textarea
          value={scene.imagePrompt}
          onChange={(e) => onChange({ imagePrompt: e.target.value })}
          rows={3}
          disabled={disabled}
          className="w-full resize-y rounded-md border border-zinc-300 bg-white p-2 text-xs font-mono text-zinc-900 outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </label>

      <div className="flex min-h-[180px] items-center justify-center overflow-hidden rounded-lg border border-dashed border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900/40">
        {scene.runStatus === "pending" && (
          <p className="px-3 text-center text-xs text-zinc-500">
            ยังไม่ได้สร้างรูป
          </p>
        )}
        {scene.runStatus === "loading" && (
          <div className="flex flex-col items-center gap-2 text-xs text-zinc-500">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-700 dark:border-t-zinc-200" />
            <p>กำลังสร้าง...</p>
          </div>
        )}
        {scene.runStatus === "done" && scene.imageUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={scene.imageUrl}
            alt={scene.title}
            className="h-full w-full object-cover"
          />
        )}
        {scene.runStatus === "error" && (
          <div className="w-full space-y-2 p-3">
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              ผิดพลาด: {scene.errorMessage}
            </p>
            {scene.errorLog && (
              <details className="text-[11px]">
                <summary className="cursor-pointer text-zinc-500">
                  ดู log
                </summary>
                <pre className="mt-1 max-h-40 overflow-auto rounded bg-zinc-100 p-2 dark:bg-zinc-900">
                  {scene.errorLog}
                </pre>
              </details>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function SceneStatusBadge({ status }: { status: SceneRunStatus }) {
  const map: Record<SceneRunStatus, { label: string; className: string }> = {
    pending: {
      label: "รอสร้าง",
      className:
        "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
    },
    loading: {
      label: "กำลังสร้าง",
      className:
        "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
    },
    done: {
      label: "เสร็จแล้ว",
      className:
        "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    },
    error: {
      label: "ผิดพลาด",
      className: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
    },
  };
  const { label, className } = map[status];
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${className}`}
    >
      {label}
    </span>
  );
}

function SaveStatusBanner({
  status,
  saveFolder,
  savedFolder,
  error,
}: {
  status: SaveStatus;
  saveFolder: string;
  savedFolder: string | null;
  error: string | null;
}) {
  if (status === "idle") return null;

  if (status === "skipped") {
    return (
      <div className="rounded-lg border border-zinc-300 bg-zinc-50 p-3 text-xs text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900/40 dark:text-zinc-400">
        ยังไม่ได้ตั้งโฟลเดอร์เซฟ — เปิด Settings จากแถบบนสุดเพื่อตั้งค่า
        แล้วรูป storyboard จะถูกเซฟลงเครื่องอัตโนมัติทุกครั้งที่สร้างเสร็จ
      </div>
    );
  }

  if (status === "saving") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-zinc-300 bg-zinc-50 p-3 text-xs text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900/40 dark:text-zinc-400">
        <div className="h-3 w-3 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-700 dark:border-t-zinc-200" />
        <span>
          กำลังเซฟลง <code className="font-mono">{saveFolder}</code>...
        </span>
      </div>
    );
  }

  if (status === "saved" && savedFolder) {
    return (
      <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
        เซฟแล้วที่{" "}
        <code className="break-all font-mono text-[11px]">{savedFolder}</code>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
        เซฟไม่สำเร็จ: {error}
      </div>
    );
  }

  return null;
}
