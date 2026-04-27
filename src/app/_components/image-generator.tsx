"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ImageIntent } from "@/lib/image-intent";

type ResultStatus = "pending" | "loading" | "done" | "error";

type Result = {
  id: string;
  scene: string | null;
  status: ResultStatus;
  imageUrl?: string;
  errorMessage?: string;
  errorLog?: string;
};

const INTENTS: {
  value: ImageIntent;
  label: string;
  hint: string;
  needsReference: boolean;
  supportsScenes: boolean;
  descriptionPlaceholder: string;
}[] = [
  {
    value: "custom",
    label: "Custom",
    hint: "พิมพ์ prompt อิสระ",
    needsReference: false,
    supportsScenes: false,
    descriptionPlaceholder:
      "เช่น: a cute red panda drinking coffee in a cozy cafe, watercolor style",
  },
  {
    value: "diagram",
    label: "Diagram",
    hint: "ภาพประกอบเชิงการศึกษา",
    needsReference: false,
    supportsScenes: false,
    descriptionPlaceholder:
      "เช่น: วงจรน้ำในธรรมชาติ — แสดงการระเหย, การควบแน่น, การตกตะกอน, การไหลของน้ำผิวดิน พร้อม label เป็นภาษาอังกฤษ",
  },
  {
    value: "blog-hero",
    label: "Blog Hero",
    hint: "ภาพ hero 16:9 พร้อมเว้นที่ใส่ headline",
    needsReference: false,
    supportsScenes: false,
    descriptionPlaceholder:
      "เช่น: บทความเกี่ยวกับการ remote work ในกรุงเทพฯ ปี 2026 — คนทำงานในคาเฟ่เก่าย่านเจริญกรุง บรรยากาศอบอุ่น มีฝนเบา ๆ ข้างนอก",
  },
  {
    value: "product-mockup",
    label: "Product Mockup",
    hint: "อัปโหลดสินค้า + ใส่หลายฉาก",
    needsReference: true,
    supportsScenes: true,
    descriptionPlaceholder:
      "อธิบายสินค้าโดยย่อ เช่น: ขวดน้ำหอมแก้วใสทรง minimalist ฉลากดำตัวอักษรทอง",
  },
  {
    value: "room-restyle",
    label: "Room Restyle",
    hint: "อัปโหลดห้อง + ใส่หลายสไตล์ตกแต่ง",
    needsReference: true,
    supportsScenes: true,
    descriptionPlaceholder:
      "อธิบายห้องโดยย่อ (จะใช้รูปอ้างอิงเป็นหลัก) เช่น: ห้องนั่งเล่นชั้นล่าง 4×5 เมตร หน้าต่างใหญ่ฝั่งซ้าย พื้นไม้",
  },
  {
    value: "hairstyle",
    label: "Hairstyle Try-On",
    hint: "อัปโหลดรูปหน้า + ลองหลายทรงผม",
    needsReference: true,
    supportsScenes: true,
    descriptionPlaceholder:
      "อธิบายตัวคุณโดยย่อ (จะใช้รูปอ้างอิงเป็นหลัก) เช่น: ผู้หญิงไทยอายุ 32 ใบหน้ารูปไข่ ผมยาวประบ่าสีน้ำตาลเข้ม อยากลองทรงสั้นบ้าง",
  },
  {
    value: "ab-variants",
    label: "A/B Variants",
    hint: "prompt เดียว → หลาย treatment",
    needsReference: false,
    supportsScenes: true,
    descriptionPlaceholder:
      "เช่น: ผู้หญิงผมเทาคมยืนหน้าหน้าต่างฝนตก",
  },
];

const SCENES_PLACEHOLDER: Record<ImageIntent, string> = {
  custom: "",
  diagram: "",
  "blog-hero": "",
  "product-mockup":
    "ฉากที่อยากให้สินค้าไปอยู่ (1 บรรทัด = 1 รูป)\n• on a marble bathroom counter with eucalyptus sprigs\n• in soft morning light on a linen-covered hotel tray\n• beside a black ceramic vase on a dark wood desk",
  "room-restyle":
    "สไตล์ตกแต่งที่อยากเห็น (1 บรรทัด = 1 รูป)\n• Scandinavian — light wood, white walls, plants, minimal\n• Japandi — neutral palette, low furniture, paper lamps\n• Mid-century modern — teak, mustard, geometric patterns",
  hairstyle:
    "ทรงผมที่อยากลอง (1 บรรทัด = 1 รูป)\n• short pixie cut with side-swept fringe, ash-blonde\n• shoulder-length beach waves, natural sun-kissed brown\n• sleek straight bob with blunt edges, jet black\n• curtain bangs with mid-length layers, copper red",
  "ab-variants":
    "treatment ของแต่ละ variant (1 บรรทัด = 1 รูป)\n• cinematic 35mm film photo, magic-hour color grade\n• flat vector illustration, geometric shapes, pastel palette\n• anime cel-shaded, clean ink lines, vibrant\n• low-poly 3D render, faceted geometry, soft AO\n• oil painting, visible brushwork, warm earth tones",
};

const MAX_REFERENCE_BYTES = 5 * 1024 * 1024;
const MAX_SCENES = 8;

export default function ImageGenerator() {
  const [intent, setIntent] = useState<ImageIntent>("custom");
  const [description, setDescription] = useState("");
  const [scenesText, setScenesText] = useState("");
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [referenceError, setReferenceError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [results, setResults] = useState<Result[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const referencePreview = useMemo(
    () => (referenceFile ? URL.createObjectURL(referenceFile) : null),
    [referenceFile],
  );

  useEffect(() => {
    if (!referencePreview) return;
    return () => URL.revokeObjectURL(referencePreview);
  }, [referencePreview]);

  const intentMeta = INTENTS.find((i) => i.value === intent)!;

  function onPickReference(file: File | null) {
    setReferenceError(null);
    if (!file) {
      setReferenceFile(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setReferenceError("ต้องเป็นไฟล์รูปภาพเท่านั้น");
      return;
    }
    if (file.size > MAX_REFERENCE_BYTES) {
      setReferenceError(
        `ไฟล์ใหญ่เกินไป (สูงสุด ${MAX_REFERENCE_BYTES / 1024 / 1024} MB)`,
      );
      return;
    }
    setReferenceFile(file);
  }

  function clearReference() {
    setReferenceFile(null);
    setReferenceError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function changeIntent(next: ImageIntent) {
    setIntent(next);
    setResults([]);
  }

  function getScenes(): string[] {
    if (!intentMeta.supportsScenes) return [""];
    const lines = scenesText
      .split("\n")
      .map((l) => l.replace(/^[•\-*]\s*/, "").trim())
      .filter((l) => l.length > 0)
      .slice(0, MAX_SCENES);
    return lines.length > 0 ? lines : [""];
  }

  const formIsValid = useMemo(() => {
    if (!description.trim()) return false;
    if (intentMeta.needsReference && !referenceFile) return false;
    if (intentMeta.supportsScenes && getScenes()[0] === "") return false;
    return true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [description, intentMeta, referenceFile, scenesText]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formIsValid || isGenerating) return;

    const scenes = getScenes();
    const initialResults: Result[] = scenes.map((s, i) => ({
      id: `${Date.now()}-${i}`,
      scene: intentMeta.supportsScenes ? s : null,
      status: "loading",
    }));
    setResults(initialResults);
    setIsGenerating(true);

    const sendReference = referenceFile && intentMeta.needsReference;
    await Promise.allSettled(
      initialResults.map(async (r, i) => {
        const scene = scenes[i];
        try {
          let res: Response;
          if (sendReference) {
            const fd = new FormData();
            fd.append("intent", intent);
            fd.append("description", description);
            if (intentMeta.supportsScenes && scene) fd.append("scene", scene);
            fd.append("referenceImage", referenceFile);
            res = await fetch("/api/generate", { method: "POST", body: fd });
          } else {
            res = await fetch("/api/generate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                intent,
                description,
                ...(intentMeta.supportsScenes && scene ? { scene } : {}),
              }),
            });
          }
          const data = await res.json();
          if (!res.ok) {
            updateResult(r.id, {
              status: "error",
              errorMessage: data?.error ?? "Generation failed",
              errorLog: data?.log,
            });
            return;
          }
          updateResult(r.id, { status: "done", imageUrl: data.imageUrl });
        } catch (err) {
          updateResult(r.id, {
            status: "error",
            errorMessage: err instanceof Error ? err.message : "Unknown error",
          });
        }
      }),
    );

    setIsGenerating(false);
  }

  function updateResult(id: string, patch: Partial<Result>) {
    setResults((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          สร้างรูปภาพ
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          เลือก intent ที่ต้องการ ใส่คำอธิบาย แล้วให้ Codex CLI สร้างรูปให้
        </p>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Intent
          </label>
          <div className="flex flex-wrap gap-2">
            {INTENTS.map((i) => {
              const active = intent === i.value;
              return (
                <button
                  key={i.value}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => changeIntent(i.value)}
                  className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                    active
                      ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                      : "border-zinc-300 bg-white hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
                  } disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <span className="font-medium">{i.label}</span>
                  <span
                    className={`text-xs ${
                      active ? "opacity-80" : "text-zinc-500"
                    }`}
                  >
                    {i.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {intent === "custom" ? "Prompt" : "คำอธิบาย"}
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={intentMeta.descriptionPlaceholder}
            rows={4}
            maxLength={2000}
            disabled={isGenerating}
            className="w-full resize-y rounded-lg border border-zinc-300 bg-white p-3 text-sm shadow-sm outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
          />
          <span className="mt-1 block text-right text-xs text-zinc-500">
            {description.length} / 2000
          </span>
        </div>

        {intentMeta.needsReference && (
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              รูปอ้างอิง (จำเป็นสำหรับ {intentMeta.label}, ≤ 5 MB)
            </label>
            <ReferenceImageInput
              file={referenceFile}
              previewUrl={referencePreview}
              error={referenceError}
              disabled={isGenerating}
              onPick={onPickReference}
              onClear={clearReference}
              inputRef={fileInputRef}
            />
          </div>
        )}

        {intentMeta.supportsScenes && (
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {intent === "product-mockup" ? "ฉาก" : "สไตล์ตกแต่ง"} (1
              บรรทัด = 1 รูป, สูงสุด {MAX_SCENES})
            </label>
            <textarea
              value={scenesText}
              onChange={(e) => setScenesText(e.target.value)}
              placeholder={SCENES_PLACEHOLDER[intent]}
              rows={5}
              disabled={isGenerating}
              className="w-full resize-y rounded-lg border border-zinc-300 bg-white p-3 font-mono text-xs shadow-sm outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
            />
            <span className="mt-1 block text-right text-xs text-zinc-500">
              {getScenes().filter((s) => s).length} variations
            </span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isGenerating || !formIsValid}
            className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            {isGenerating ? "กำลังสร้าง..." : "Generate"}
          </button>
        </div>
      </form>

      <section className="flex min-h-[320px] flex-col gap-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-6 dark:border-zinc-700 dark:bg-zinc-900/40">
        {results.length === 0 && !isGenerating && (
          <p className="m-auto text-sm text-zinc-500">
            รูปภาพจะแสดงที่นี่หลังจากสร้างเสร็จ
          </p>
        )}

        {results.length === 1 && !intentMeta.supportsScenes && (
          <SingleResult result={results[0]} description={description} />
        )}

        {(results.length > 1 || intentMeta.supportsScenes) &&
          results.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((r) => (
                <ResultCard key={r.id} result={r} />
              ))}
            </div>
          )}
      </section>
    </div>
  );
}

function SingleResult({
  result,
  description,
}: {
  result: Result;
  description: string;
}) {
  if (result.status === "loading") {
    return (
      <div className="m-auto flex flex-col items-center gap-3 text-sm text-zinc-500">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-700 dark:border-t-zinc-200" />
        <p>Codex กำลังสร้างรูปอยู่ อาจใช้เวลาสักครู่...</p>
      </div>
    );
  }
  if (result.status === "done" && result.imageUrl) {
    return (
      <figure className="m-auto flex w-full flex-col items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={result.imageUrl}
          alt={description}
          className="max-h-[640px] w-auto rounded-lg shadow-md"
        />
        <figcaption className="max-w-prose text-center text-xs text-zinc-500">
          {description}
        </figcaption>
      </figure>
    );
  }
  if (result.status === "error") {
    return (
      <div className="w-full space-y-2">
        <p className="text-sm font-medium text-red-600 dark:text-red-400">
          เกิดข้อผิดพลาด: {result.errorMessage}
        </p>
        {result.errorLog && (
          <details className="text-xs">
            <summary className="cursor-pointer text-zinc-500">
              ดู log จาก codex
            </summary>
            <pre className="mt-2 max-h-72 overflow-auto rounded-md bg-zinc-100 p-3 text-xs dark:bg-zinc-900">
              {result.errorLog}
            </pre>
          </details>
        )}
      </div>
    );
  }
  return null;
}

function ResultCard({ result }: { result: Result }) {
  return (
    <article className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/40">
      {result.scene && (
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          {result.scene}
        </p>
      )}
      <div className="flex min-h-[180px] items-center justify-center overflow-hidden rounded-lg border border-dashed border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900/40">
        {result.status === "loading" && (
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-700 dark:border-t-zinc-200" />
        )}
        {result.status === "done" && result.imageUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={result.imageUrl}
            alt={result.scene ?? ""}
            className="h-full w-full object-cover"
          />
        )}
        {result.status === "error" && (
          <div className="w-full space-y-1 p-2">
            <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
              {result.errorMessage}
            </p>
            {result.errorLog && (
              <details className="text-[10px]">
                <summary className="cursor-pointer text-zinc-500">log</summary>
                <pre className="mt-1 max-h-32 overflow-auto rounded bg-zinc-100 p-1 dark:bg-zinc-900">
                  {result.errorLog}
                </pre>
              </details>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function ReferenceImageInput({
  file,
  previewUrl,
  error,
  disabled,
  onPick,
  onClear,
  inputRef,
}: {
  file: File | null;
  previewUrl: string | null;
  error: string | null;
  disabled: boolean;
  onPick: (file: File | null) => void;
  onClear: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <label
          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 ${
            disabled ? "cursor-not-allowed opacity-50" : ""
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            disabled={disabled}
            onChange={(e) => onPick(e.target.files?.[0] ?? null)}
            className="hidden"
          />
          {file ? "เปลี่ยนรูป" : "เลือกรูปอ้างอิง"}
        </label>

        {file && (
          <>
            <span className="text-xs text-zinc-500">
              {file.name} · {(file.size / 1024).toFixed(0)} KB
            </span>
            <button
              type="button"
              disabled={disabled}
              onClick={onClear}
              className="text-xs font-medium text-red-600 hover:text-red-700 disabled:opacity-50 dark:text-red-400"
            >
              ลบรูป
            </button>
          </>
        )}
      </div>

      {previewUrl && (
        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 p-2 dark:border-zinc-800 dark:bg-zinc-900/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="reference preview"
            className="max-h-40 w-auto rounded"
          />
        </div>
      )}

      {error && (
        <p className="text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
