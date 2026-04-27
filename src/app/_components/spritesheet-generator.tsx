"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type {
  AnimationType,
  AssetType,
  DirectionCount,
  FrameSize,
  Layout,
  ModelPreset,
  SheetMeta,
  StylePreset,
} from "@/lib/sprite-prompt";

type LayoutKind = Layout["kind"];

type GenState =
  | { status: "idle" }
  | { status: "loading" }
  | {
      status: "success";
      imageUrl: string;
      description: string;
      sheet: SheetMeta;
    }
  | { status: "error"; message: string; log?: string };

type FormState = {
  description: string;
  assetType: AssetType;
  frameSize: FrameSize;
  style: StylePreset;
  model: ModelPreset;
  layoutKind: LayoutKind;
  animation: AnimationType;
  frameCount: number;
  directionCount: DirectionCount;
  background: "transparent" | "solid";
  bgColor: string;
};

const MAX_REFERENCE_BYTES = 5 * 1024 * 1024;

const ASSET_TYPES: { value: AssetType; label: string }[] = [
  { value: "character", label: "ตัวละคร" },
  { value: "prop", label: "ไอเทม / Prop" },
  { value: "scene", label: "ฉาก" },
  { value: "tileset", label: "Tileset" },
  { value: "icon", label: "Icon" },
];

const STYLES: { value: StylePreset; label: string; hint: string }[] = [
  { value: "nes", label: "NES", hint: "8-bit, ~25 สี" },
  { value: "gameboy", label: "GameBoy", hint: "monochrome 4 เฉด" },
  { value: "snes", label: "SNES", hint: "16-bit, dithering" },
  { value: "modern", label: "Modern Indie", hint: "32-48 สี painterly" },
  { value: "monochrome", label: "1-bit", hint: "ขาว-ดำล้วน" },
  { value: "voxel", label: "Voxel", hint: "Minecraft cube art" },
];

const MODELS: { value: ModelPreset; label: string; hint: string }[] = [
  { value: "flux-pixel", label: "Flux-Pixel", hint: "modern, balanced" },
  { value: "retro-diffusion", label: "Retro Diffusion", hint: "นอสตัลเจีย, อบอุ่น" },
  { value: "ideogram-crisp", label: "Ideogram-Crisp", hint: "เส้นชัด คอนทราสต์สูง" },
  { value: "qwen-soft", label: "Qwen-Soft", hint: "shading นุ่มนวล" },
  { value: "sana-sharp", label: "Sana-Sharp", hint: "minimal, สีเรียบ" },
];

const FRAME_SIZES: FrameSize[] = [16, 32, 64, 128];

const ANIMATIONS: { value: AnimationType; label: string; defaultFrames: number }[] = [
  { value: "idle", label: "Idle", defaultFrames: 4 },
  { value: "walk", label: "Walk", defaultFrames: 6 },
  { value: "run", label: "Run", defaultFrames: 8 },
  { value: "attack", label: "Attack", defaultFrames: 6 },
  { value: "jump", label: "Jump", defaultFrames: 4 },
  { value: "death", label: "Death", defaultFrames: 5 },
  { value: "cast", label: "Cast", defaultFrames: 6 },
  { value: "explosion", label: "Explosion FX", defaultFrames: 8 },
  { value: "impact", label: "Impact FX", defaultFrames: 6 },
  { value: "shockwave", label: "Shockwave FX", defaultFrames: 6 },
];

const LAYOUT_OPTIONS: { value: LayoutKind; label: string; hint: string }[] = [
  { value: "single", label: "Single", hint: "1 ภาพเดี่ยว" },
  { value: "animation", label: "Animation", hint: "แอนิเมชัน 1 แถว" },
  { value: "directions", label: "Directions", hint: "หลายมุมมอง 4/8 ทิศ" },
  {
    value: "animation-directions",
    label: "Anim × Dir",
    hint: "ตาราง direction × frame",
  },
  { value: "autotile-16", label: "Autotile-16", hint: "Tileset 4×4 mini-blob" },
  {
    value: "autotile-blob-47",
    label: "Autotile-47",
    hint: "Tileset 47 Wang blob",
  },
  {
    value: "model-sheet",
    label: "Model Sheet",
    hint: "3×3 angle/expression/pose ของตัวละคร",
  },
];

const MIN_FRAMES = 2;
const MAX_FRAMES = 12;

const INITIAL_FORM: FormState = {
  description: "",
  assetType: "character",
  frameSize: 32,
  style: "modern",
  model: "flux-pixel",
  layoutKind: "animation",
  animation: "walk",
  frameCount: 6,
  directionCount: 4,
  background: "transparent",
  bgColor: "#1a1a1a",
};

export default function SpriteSheetGenerator() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [state, setState] = useState<GenState>({ status: "idle" });
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [referenceError, setReferenceError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const referencePreview = useMemo(
    () => (referenceFile ? URL.createObjectURL(referenceFile) : null),
    [referenceFile],
  );

  function patch(p: Partial<FormState>) {
    setForm((prev) => ({ ...prev, ...p }));
  }

  function selectAnimation(animation: AnimationType) {
    const meta = ANIMATIONS.find((a) => a.value === animation);
    patch({
      animation,
      frameCount: meta ? meta.defaultFrames : form.frameCount,
    });
  }

  useEffect(() => {
    if (!referencePreview) return;
    return () => URL.revokeObjectURL(referencePreview);
  }, [referencePreview]);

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

  const layoutPreview = useMemo(() => describeLayoutPreview(form), [form]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.description.trim() || state.status === "loading") return;

    const payload = {
      description: form.description,
      assetType: form.assetType,
      frameSize: form.frameSize,
      style: form.style,
      model: form.model,
      layout: buildLayoutPayload(form),
      background:
        form.background === "transparent"
          ? { kind: "transparent" }
          : { kind: "solid", color: form.bgColor },
    };

    setState({ status: "loading" });
    try {
      let res: Response;
      if (referenceFile) {
        const fd = new FormData();
        fd.append("config", JSON.stringify(payload));
        fd.append("referenceImage", referenceFile);
        res = await fetch("/api/spritesheet", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/spritesheet", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      const data = await res.json();
      if (!res.ok) {
        setState({
          status: "error",
          message: data?.error ?? "Generation failed",
          log: data?.log,
        });
        return;
      }
      setState({
        status: "success",
        imageUrl: data.imageUrl,
        description: data.description,
        sheet: data.sheet,
      });
    } catch (err) {
      setState({
        status: "error",
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  const loading = state.status === "loading";
  const layoutHasAnimation =
    form.layoutKind === "animation" ||
    form.layoutKind === "animation-directions";
  const layoutHasDirections =
    form.layoutKind === "directions" ||
    form.layoutKind === "animation-directions";

  return (
    <div className="flex flex-col gap-8">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          สร้าง Pixel-Art Sprite Sheet
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          ออกแบบตัวละคร / ไอเทม / ฉาก แบบพิกเซลอาร์ตสำหรับเกม 2D เลือก layout
          แอนิเมชัน หรือ rotation ได้ Codex จะสร้างเป็น sprite sheet PNG ภาพเดียว
          พร้อมใช้สไลซ์ในเอนจิน
        </p>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <Field label="ประเภทของ asset">
          <SegmentedGroup
            value={form.assetType}
            options={ASSET_TYPES}
            disabled={loading}
            onChange={(v) => patch({ assetType: v as AssetType })}
          />
        </Field>

        <Field label="คำอธิบาย">
          <textarea
            value={form.description}
            onChange={(e) => patch({ description: e.target.value })}
            placeholder="เช่น: a small fantasy knight with red plume, silver armor, holding a longsword and round shield"
            rows={4}
            maxLength={1000}
            disabled={loading}
            className="w-full resize-y rounded-lg border border-zinc-300 bg-white p-3 text-sm shadow-sm outline-none transition-colors focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
          />
          <span className="mt-1 block text-right text-xs text-zinc-500">
            {form.description.length} / 1000
          </span>
        </Field>

        <Field label="รูปอ้างอิง (optional, ≤ 5 MB)">
          <ReferenceImageInput
            file={referenceFile}
            previewUrl={referencePreview}
            error={referenceError}
            disabled={loading}
            onPick={onPickReference}
            onClear={clearReference}
            inputRef={fileInputRef}
          />
        </Field>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Field label="สไตล์พิกเซลอาร์ต">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {STYLES.map((s) => {
                const active = form.style === s.value;
                return (
                  <button
                    key={s.value}
                    type="button"
                    disabled={loading}
                    onClick={() => patch({ style: s.value })}
                    className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                      active
                        ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                        : "border-zinc-300 bg-white hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    <span className="font-medium">{s.label}</span>
                    <span
                      className={`text-xs ${
                        active ? "opacity-80" : "text-zinc-500"
                      }`}
                    >
                      {s.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </Field>

          <Field label="ขนาดต่อเฟรม (px)">
            <SegmentedGroup
              value={form.frameSize}
              options={FRAME_SIZES.map((s) => ({
                value: s,
                label: `${s}×${s}`,
              }))}
              disabled={loading}
              onChange={(v) => patch({ frameSize: v as FrameSize })}
            />
          </Field>
        </div>

        <Field label="Model preset (เป็น prompt preset — ใช้ Codex ตัวเดียว แต่ปรับแนวสไตล์)">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {MODELS.map((m) => {
              const active = form.model === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  disabled={loading}
                  onClick={() => patch({ model: m.value })}
                  className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                    active
                      ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                      : "border-zinc-300 bg-white hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
                  } disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <span className="font-medium">{m.label}</span>
                  <span
                    className={`text-xs ${
                      active ? "opacity-80" : "text-zinc-500"
                    }`}
                  >
                    {m.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </Field>

        <Field label="Layout ของ sheet">
          <SegmentedGroup
            value={form.layoutKind}
            options={LAYOUT_OPTIONS.map((o) => ({
              value: o.value,
              label: o.label,
              hint: o.hint,
            }))}
            disabled={loading}
            onChange={(v) => patch({ layoutKind: v as LayoutKind })}
          />
        </Field>

        {(layoutHasAnimation || layoutHasDirections) && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {layoutHasAnimation && (
              <>
                <Field label="ประเภทแอนิเมชัน">
                  <div className="flex flex-wrap gap-2">
                    {ANIMATIONS.map((a) => {
                      const active = form.animation === a.value;
                      return (
                        <button
                          key={a.value}
                          type="button"
                          disabled={loading}
                          onClick={() => selectAnimation(a.value)}
                          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                            active
                              ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                              : "border-zinc-300 bg-white hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
                          } disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                          {a.label}
                        </button>
                      );
                    })}
                  </div>
                </Field>

                <Field label={`จำนวนเฟรม (${MIN_FRAMES}-${MAX_FRAMES})`}>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={MIN_FRAMES}
                      max={MAX_FRAMES}
                      value={form.frameCount}
                      onChange={(e) =>
                        patch({ frameCount: Number(e.target.value) })
                      }
                      disabled={loading}
                      className="flex-1"
                    />
                    <span className="w-8 text-right text-sm font-medium">
                      {form.frameCount}
                    </span>
                  </div>
                </Field>
              </>
            )}

            {layoutHasDirections && (
              <Field label="จำนวนทิศทาง">
                <SegmentedGroup
                  value={form.directionCount}
                  options={[
                    { value: 4, label: "4 ทิศ (N/E/S/W)" },
                    { value: 8, label: "8 ทิศ" },
                  ]}
                  disabled={loading}
                  onChange={(v) =>
                    patch({ directionCount: v as DirectionCount })
                  }
                />
              </Field>
            )}
          </div>
        )}

        <Field label="พื้นหลัง">
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedGroup
              value={form.background}
              options={[
                { value: "transparent", label: "โปร่งใส" },
                { value: "solid", label: "สีพื้น" },
              ]}
              disabled={loading}
              onChange={(v) =>
                patch({ background: v as "transparent" | "solid" })
              }
            />
            {form.background === "solid" && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="color"
                  value={form.bgColor}
                  onChange={(e) => patch({ bgColor: e.target.value })}
                  disabled={loading}
                  className="h-8 w-12 cursor-pointer rounded border border-zinc-300 dark:border-zinc-700"
                />
                <span className="font-mono text-xs">{form.bgColor}</span>
              </label>
            )}
          </div>
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/40">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {layoutPreview}
          </p>
          <button
            type="submit"
            disabled={loading || !form.description.trim()}
            className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            {loading ? "กำลังสร้าง..." : "สร้าง Sprite Sheet"}
          </button>
        </div>
      </form>

      <section className="flex min-h-[320px] flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-6 dark:border-zinc-700 dark:bg-zinc-900/40">
        {state.status === "idle" && (
          <p className="text-sm text-zinc-500">
            Sprite sheet จะแสดงที่นี่หลังจากสร้างเสร็จ
          </p>
        )}

        {state.status === "loading" && (
          <div className="flex flex-col items-center gap-3 text-sm text-zinc-500">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-700 dark:border-t-zinc-200" />
            <p>Codex กำลังสร้าง sprite sheet อาจใช้เวลาสักครู่...</p>
          </div>
        )}

        {state.status === "success" && (
          <SpriteResult
            imageUrl={state.imageUrl}
            description={state.description}
            sheet={state.sheet}
          />
        )}

        {state.status === "error" && (
          <div className="w-full space-y-2">
            <p className="text-sm font-medium text-red-600 dark:text-red-400">
              เกิดข้อผิดพลาด: {state.message}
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
      </section>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
        {label}
      </label>
      {children}
    </div>
  );
}

function SegmentedGroup<T extends string | number>({
  value,
  options,
  disabled,
  onChange,
}: {
  value: T;
  options: { value: T; label: string; hint?: string }[];
  disabled?: boolean;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={`flex flex-col items-start rounded-lg border px-3 py-1.5 text-left text-sm transition-colors ${
              active
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "border-zinc-300 bg-white hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <span>{o.label}</span>
            {o.hint && (
              <span
                className={`text-[11px] ${
                  active ? "opacity-80" : "text-zinc-500"
                }`}
              >
                {o.hint}
              </span>
            )}
          </button>
        );
      })}
    </div>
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

        {!file && (
          <span className="text-xs text-zinc-500">
            ใส่รูปเพื่อให้ Codex ยึดเป็นแนวสไตล์/ตัวละครเวลาสร้าง sprite
          </span>
        )}
      </div>

      {previewUrl && (
        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 p-2 dark:border-zinc-800 dark:bg-zinc-900/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="reference preview"
            className="max-h-40 w-auto rounded"
            style={{ imageRendering: "pixelated" }}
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

function SpriteResult({
  imageUrl,
  description,
  sheet,
}: {
  imageUrl: string;
  description: string;
  sheet: SheetMeta;
}) {
  return (
    <figure className="flex w-full flex-col items-center gap-3">
      <div className="overflow-auto rounded-lg border border-zinc-300 bg-[conic-gradient(at_50%_50%,#e5e5e5_0_25%,#ffffff_0_50%,#e5e5e5_0_75%,#ffffff_0)] bg-[length:16px_16px] p-2 dark:border-zinc-700 dark:bg-[conic-gradient(at_50%_50%,#27272a_0_25%,#3f3f46_0_50%,#27272a_0_75%,#3f3f46_0)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={description}
          style={{ imageRendering: "pixelated" }}
          className="max-h-[600px] w-auto"
        />
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400 sm:grid-cols-4">
        <Meta label="Frame size" value={`${sheet.frameWidth}×${sheet.frameHeight}px`} />
        <Meta label="Grid" value={`${sheet.columns} × ${sheet.rows}`} />
        <Meta
          label="Canvas"
          value={`${sheet.canvasWidth}×${sheet.canvasHeight}px`}
        />
        <Meta label="Layout" value={sheet.layoutDescription} />
      </dl>

      <a
        href={imageUrl}
        download
        className="text-xs font-medium text-zinc-700 underline underline-offset-2 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100"
      >
        ดาวน์โหลด PNG
      </a>

      <figcaption className="max-w-prose text-center text-xs text-zinc-500">
        {description}
      </figcaption>
    </figure>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-zinc-500">
        {label}
      </dt>
      <dd className="font-medium text-zinc-700 dark:text-zinc-300">{value}</dd>
    </div>
  );
}

function describeLayoutPreview(form: FormState): string {
  const fs = form.frameSize;
  switch (form.layoutKind) {
    case "single":
      return `จะได้: 1 ภาพ ${fs}×${fs}px`;
    case "animation":
      return `จะได้: แอนิเมชัน ${form.animation} ${form.frameCount} เฟรม → ${fs * form.frameCount}×${fs}px`;
    case "directions":
      return `จะได้: ${form.directionCount} ทิศทาง → ${fs * form.directionCount}×${fs}px`;
    case "animation-directions":
      return `จะได้: ${form.directionCount} ทิศ × ${form.frameCount} เฟรม (${form.animation}) → ${fs * form.frameCount}×${fs * form.directionCount}px`;
    case "autotile-16":
      return `จะได้: tileset 4×4 (16 tile) → ${fs * 4}×${fs * 4}px เหมาะกับ autotile แบบง่าย`;
    case "autotile-blob-47":
      return `จะได้: tileset 8×6 (47 tile + 1 ว่าง) → ${fs * 8}×${fs * 6}px เหมาะกับ Wang blob autotile`;
    case "model-sheet":
      return `จะได้: model sheet 3×3 → ${fs * 3}×${fs * 3}px (angles + expressions + poses ของตัวละครเดียวกัน)`;
  }
}

function buildLayoutPayload(form: FormState) {
  switch (form.layoutKind) {
    case "single":
      return { kind: "single" };
    case "animation":
      return {
        kind: "animation",
        animation: form.animation,
        frameCount: form.frameCount,
      };
    case "directions":
      return {
        kind: "directions",
        directionCount: form.directionCount,
      };
    case "animation-directions":
      return {
        kind: "animation-directions",
        animation: form.animation,
        frameCount: form.frameCount,
        directionCount: form.directionCount,
      };
    case "autotile-16":
      return { kind: "autotile-16" };
    case "autotile-blob-47":
      return { kind: "autotile-blob-47" };
    case "model-sheet":
      return { kind: "model-sheet" };
  }
}
